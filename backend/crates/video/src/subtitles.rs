//! Subtitle tracks: parsing WebVTT (servo-webvtt, the specification's
//! parser) and SubRip (fasrt), and storing tracks.
//!
//! Whatever is uploaded is parsed into cues and written back out (by fasrt)
//! as a clean WebVTT file: timings are validated, cues sorted, comments,
//! style and region blocks dropped, cue settings normalized. That file is stored in the media bucket
//! under a content-addressed key and served publicly like the video's
//! streams (`<track src>` needs a plain URL).
use std::{cell::RefCell, time::Duration};

use fasrt::{
    srt::{
        self,
        text::{Tag, TextParser, TextToken},
    },
    vtt,
};
use servo_webvtt::{
    IncrementalWebVTTParser, WebVttParserSink,
    cue::settings::{
        WebVttCue, WebVttLineAlignment, WebVttLineAndPositionSetting, WebVttPositionAlignment, WebVttSnapToLines,
        WebVttTextAlignment, WebVttWritingDirection,
    },
};
use tokuly_core::{keys::sha256_hex, prelude::*, storage::Bucket};
use tokuly_media::assets;
use tokuly_proto::{
    media::AssetPurpose,
    video::{SubtitleFormat, SubtitleTrack},
};

use crate::{validate, videos::VideoRow};

/// Largest subtitle file accepted, in bytes.
pub const MAX_BYTES: usize = 1024 * 1024;
/// Most cues one track may have.
pub const MAX_CUES: usize = 50_000;
/// Most tracks one video may have.
pub const MAX_TRACKS: i64 = 50;

const FORMAT_VTT: i32 = SubtitleFormat::SUBTITLE_FORMAT_VTT as i32;
const FORMAT_SRT: i32 = SubtitleFormat::SUBTITLE_FORMAT_SRT as i32;

// ───────────────────────────── parsing ─────────────────────────────

#[derive(Debug, Clone, PartialEq)]
pub struct Cue {
    pub start_ms: u64,
    pub end_ms: u64,
    /// WebVTT cue settings (`line:0 align:start`), none for SRT.
    pub settings: Option<vtt::CueOptions<'static>>,
    pub text: String,
}

/// A parsed subtitle file, ready to store.
#[derive(Debug, Clone, PartialEq)]
pub struct Parsed {
    /// What the file was uploaded as (`SubtitleFormat` number).
    pub format: i32,
    pub cues: Vec<Cue>,
}

fn invalid(message: &str) -> AppError {
    AppError::invalid("SUBTITLE_INVALID", message.to_owned())
}

/// Cue text as it goes into the WebVTT file: no arrows (they would start a
/// new cue) and no blank lines (they would end it).
fn clean_text(text: &str) -> String {
    text.lines()
        .map(|line| line.trim_end().replace("-->", "→"))
        .filter(|line| !line.trim().is_empty())
        .collect::<Vec<_>>()
        .join("\n")
}

/// Collects the cues of a WebVTT parse.
#[derive(Default)]
struct Cues(RefCell<Vec<WebVttCue>>);

impl WebVttParserSink<()> for Cues {
    fn consume_cue(&self, _: &mut (), cue: WebVttCue) {
        self.0.borrow_mut().push(cue);
    }
}

/// Parses WebVTT with the specification's parser (servo-webvtt). `None` when
/// the file does not start with the WebVTT signature. Blocks the parser
/// skips (comments, styles, regions, cues without a valid timing line) are
/// left out, as browsers leave them out.
fn parse_vtt(text: &str) -> Option<Vec<Cue>> {
    let mut parser = IncrementalWebVTTParser::new(Cues::default());
    parser.parse_sync(&mut (), text).ok()?;
    let cues = parser.sink.0.take();
    Some(
        cues.into_iter()
            .map(|cue| Cue {
                start_ms: millis(cue.start_time),
                end_ms: millis(cue.end_time),
                settings: settings(&cue),
                text: clean_text(&cue.text),
            })
            .collect(),
    )
}

fn millis(seconds: f64) -> u64 {
    (seconds * 1000.0).round().max(0.0) as u64
}

/// The settings of a parsed cue that differ from the defaults, as fasrt
/// writes them.
fn settings(cue: &WebVttCue) -> Option<vtt::CueOptions<'static>> {
    let percent = vtt::Percentage::try_with;
    let mut options = vtt::CueOptions::default();
    options.update_vertical(match cue.writing_direction {
        WebVttWritingDirection::Horizontal => None,
        WebVttWritingDirection::VerticalGrowingLeft => Some(vtt::Vertical::Rl),
        WebVttWritingDirection::VerticalGrowingRight => Some(vtt::Vertical::Lr),
    });
    if let WebVttLineAndPositionSetting::Double(value) = cue.line {
        let value = match cue.snap_to_lines {
            WebVttSnapToLines::Yes => Some(vtt::LineValue::Number(value as i32)),
            WebVttSnapToLines::No => percent(value).map(vtt::LineValue::Percentage),
        };
        let alignment = match cue.line_alignment {
            WebVttLineAlignment::Start => None,
            WebVttLineAlignment::Center => Some(vtt::LineAlign::Center),
            WebVttLineAlignment::End => Some(vtt::LineAlign::End),
        };
        options.update_line(value.map(|value| vtt::Line::new(value).maybe_alignment(alignment)));
    }
    if let WebVttLineAndPositionSetting::Double(value) = cue.position {
        let alignment = match cue.position_alignment {
            WebVttPositionAlignment::Auto => None,
            WebVttPositionAlignment::LineLeft => Some(vtt::PositionAlign::LineLeft),
            WebVttPositionAlignment::Center => Some(vtt::PositionAlign::Center),
            WebVttPositionAlignment::LineRight => Some(vtt::PositionAlign::LineRight),
        };
        options.update_position(percent(value).map(|value| vtt::Position::new(value).maybe_alignment(alignment)));
    }
    if cue.size.0 != 100.0 {
        options.update_size(percent(cue.size.0).map(vtt::Size::new));
    }
    options.update_align(match cue.text_alignment {
        WebVttTextAlignment::Center => None,
        WebVttTextAlignment::Start => Some(vtt::Align::Start),
        WebVttTextAlignment::End => Some(vtt::Align::End),
        WebVttTextAlignment::Left => Some(vtt::Align::Left),
        WebVttTextAlignment::Right => Some(vtt::Align::Right),
    });
    (options != vtt::CueOptions::default()).then_some(options)
}

/// Parses SubRip with fasrt (the cue numbers may be missing). What SubRip
/// carries that WebVTT does not know goes: `{\an8}` style overrides and
/// `<font>` tags. `<b>`, `<i>` and `<u>` mean the same in both formats and stay.
fn parse_srt(text: &str) -> AppResult<Vec<Cue>> {
    let options = srt::Options::strict().with_allow_missing_index(true).with_monotonic_index(false);
    srt::Parser::with_options(text, options)
        .map(|entry| {
            let entry = entry.map_err(|_| invalid("not a WebVTT or SRT file, or a cue has no valid timing line"))?;
            let header = entry.header_ref();
            let mut body = String::new();
            for token in TextParser::new(entry.body()) {
                match token {
                    TextToken::Text(text) => body.push_str(text),
                    TextToken::LineBreak => body.push('\n'),
                    TextToken::StartTag(tag) => body.push_str(kept_tag(tag.tag(), "<")),
                    TextToken::EndTag(tag) => body.push_str(kept_tag(tag, "</")),
                    TextToken::InlineCode(_) => {}
                }
            }
            Ok(Cue {
                start_ms: header.start().to_duration().as_millis() as u64,
                end_ms: header.end().to_duration().as_millis() as u64,
                settings: None,
                text: clean_text(&body),
            })
        })
        .collect()
}

/// `<b>`, `<i>` or `<u>` (opened or closed by `open`), nothing for the rest.
fn kept_tag(tag: Tag, open: &str) -> &'static str {
    match (tag, open) {
        (Tag::Bold, "<") => "<b>",
        (Tag::Bold, _) => "</b>",
        (Tag::Italic, "<") => "<i>",
        (Tag::Italic, _) => "</i>",
        (Tag::Underline, "<") => "<u>",
        (Tag::Underline, _) => "</u>",
        _ => "",
    }
}

/// Parses a WebVTT or SRT file. Fails with `SUBTITLE_TOO_LARGE` or
/// `SUBTITLE_INVALID` (not text, neither format, malformed or backwards
/// timings, no cues).
pub fn parse(bytes: &[u8]) -> AppResult<Parsed> {
    ensure!(bytes.len() <= MAX_BYTES, invalid, "SUBTITLE_TOO_LARGE", "subtitle files are at most 1 MiB");
    let text = std::str::from_utf8(bytes).map_err(|_| invalid("subtitle files must be UTF-8 text"))?;
    // The input conversion the WebVTT parser expects done (line breaks), and NULs dropped.
    let text = text.trim_start_matches('\u{feff}').replace("\r\n", "\n").replace('\r', "\n").replace('\0', "");
    // A line of only spaces separates cues like an empty one.
    let text = text.lines().map(|line| if line.trim().is_empty() { "" } else { line }).collect::<Vec<_>>().join("\n");
    let body = text.trim_start();
    let (format, cues) = match parse_vtt(body) {
        Some(cues) => (FORMAT_VTT, cues),
        None => (FORMAT_SRT, parse_srt(body)?),
    };
    if cues.iter().any(|cue| cue.end_ms <= cue.start_ms) {
        return Err(invalid("a cue ends before it starts"));
    }
    let mut cues: Vec<Cue> = cues.into_iter().filter(|cue| !cue.text.is_empty()).collect();
    if cues.is_empty() {
        return Err(invalid("the file has no cues"));
    }
    if cues.len() > MAX_CUES {
        return Err(invalid("the file has too many cues"));
    }
    cues.sort_by_key(|cue| (cue.start_ms, cue.end_ms));
    Ok(Parsed { format, cues })
}

impl Parsed {
    /// The track as a WebVTT file (written by fasrt).
    pub fn to_vtt(&self) -> String {
        let mut writer = vtt::Writer::new(Vec::new());
        for cue in &self.cues {
            let timestamp = |ms: u64| vtt::Timestamp::from_duration(Duration::from_millis(ms));
            let header =
                vtt::Header::new(timestamp(cue.start_ms), timestamp(cue.end_ms)).maybe_settings(cue.settings.clone());
            // Writing into a Vec cannot fail.
            let _ = writer.write(&vtt::Block::Cue(vtt::Cue::new(header, cue.text.as_str())));
        }
        if self.cues.is_empty() {
            let _ = writer.write_header(None);
        }
        String::from_utf8(writer.into_inner()).unwrap_or_default()
    }
}

// ───────────────────────────── storage ─────────────────────────────

#[derive(Debug, Clone, sqlx::FromRow)]
pub struct SubtitleRow {
    pub id: Uuid,
    pub video_id: Uuid,
    pub language: String,
    pub label: String,
    pub object_key: String,
    pub is_default: bool,
    pub original_format: i32,
    pub cue_count: i32,
    pub created_at: Time,
}

const COLUMNS: &str =
    "s.id, s.video_id, s.language, s.label, s.object_key, s.is_default, s.original_format, s.cue_count, s.created_at";

impl SubtitleRow {
    pub fn to_proto(&self, core: &Core) -> SubtitleTrack {
        SubtitleTrack {
            id: self.id.to_string(),
            language: self.language.clone(),
            label: self.label.clone(),
            url: core.storage.media_url(&self.object_key),
            is_default: self.is_default,
            original_format: self.original_format.into(),
            cue_count: self.cue_count,
            created_at: ts(self.created_at),
            ..Default::default()
        }
    }
}

/// Key prefix of every subtitle file of a video.
pub fn object_prefix(video_id: Uuid) -> String {
    format!("subtitles/{video_id}/")
}

fn object_key(video_id: Uuid, subtitle_id: Uuid, vtt: &str) -> String {
    format!("{}{subtitle_id}-{}.vtt", object_prefix(video_id), &sha256_hex(vtt.as_bytes())[..16])
}

async fn store(core: &Core, key: &str, vtt: String) -> AppResult<()> {
    core.storage
        .put_with_cache(
            Bucket::Media,
            key,
            vtt.into_bytes(),
            "text/vtt; charset=utf-8",
            Some("public, max-age=31536000, immutable"),
        )
        .await
}

/// Where the content of a track comes from.
#[derive(Debug, Clone)]
pub enum Source {
    /// An upload with `ASSET_PURPOSE_SUBTITLE` owned by the caller.
    Asset(Uuid),
    /// The file's text.
    Content(String),
}

/// Reads and parses a source. An uploaded asset is only a way to get the
/// bytes here: the track keeps its own copy, so the upload is deleted.
async fn load(core: &Core, owner_id: Uuid, source: Source) -> AppResult<Parsed> {
    match source {
        Source::Content(content) => parse(content.as_bytes()),
        Source::Asset(asset_id) => {
            let asset =
                assets::require_ready(core, asset_id, owner_id, &[AssetPurpose::ASSET_PURPOSE_SUBTITLE]).await?;
            ensure!(
                asset.size_bytes <= MAX_BYTES as i64,
                invalid,
                "SUBTITLE_TOO_LARGE",
                "subtitle files are at most 1 MiB"
            );
            let bytes = assets::read_original(core, &asset, MAX_BYTES as i64).await?;
            let parsed = parse(&bytes)?;
            if let Err(error) = assets::delete(core, asset_id, Some(owner_id)).await {
                tracing::debug!(%asset_id, %error, "subtitle upload not deleted; the media janitor will collect it");
            }
            Ok(parsed)
        }
    }
}

/// Tracks of a video: the default one first, then by language.
pub async fn list(core: &Core, video_id: Uuid) -> AppResult<Vec<SubtitleTrack>> {
    let rows: Vec<SubtitleRow> = sqlx::query_as(sqlx::AssertSqlSafe(format!(
        "SELECT {COLUMNS} FROM video_subtitles s WHERE s.video_id = $1 ORDER BY s.is_default DESC, s.language, s.id"
    )))
    .bind(video_id)
    .fetch_all(&core.db)
    .await?;
    Ok(rows.iter().map(|row| row.to_proto(core)).collect())
}

/// A track that belongs to a video of `owner_id`.
pub async fn find_owned(core: &Core, owner_id: Uuid, subtitle_id: Uuid) -> AppResult<SubtitleRow> {
    let row: Option<SubtitleRow> = sqlx::query_as(sqlx::AssertSqlSafe(format!(
        "SELECT {COLUMNS} FROM video_subtitles s JOIN videos v ON v.id = s.video_id WHERE s.id = $1 AND v.owner_id = $2"
    )))
    .bind(subtitle_id)
    .bind(owner_id)
    .fetch_optional(&core.db)
    .await?;
    row.or_not_found("SUBTITLE_NOT_FOUND", "subtitle track not found")
}

async fn find(core: &Core, subtitle_id: Uuid) -> AppResult<SubtitleRow> {
    let row: Option<SubtitleRow> =
        sqlx::query_as(sqlx::AssertSqlSafe(format!("SELECT {COLUMNS} FROM video_subtitles s WHERE s.id = $1")))
            .bind(subtitle_id)
            .fetch_optional(&core.db)
            .await?;
    row.or_not_found("SUBTITLE_NOT_FOUND", "subtitle track not found")
}

fn language_exists(error: sqlx::Error) -> AppError {
    let error = AppError::from(error);
    if error.is_already_exists() {
        AppError::already_exists("SUBTITLE_LANGUAGE_EXISTS", "this video already has a track in that language")
    } else {
        error
    }
}

/// Adds a track to `video` (which the caller owns).
pub async fn add(
    core: &Core,
    video: &VideoRow,
    source: Source,
    language: &str,
    label: &str,
    is_default: bool,
) -> AppResult<SubtitleTrack> {
    let language = validate::subtitle_language(language)?;
    let label = validate::subtitle_label(label, &language)?;
    let (count, taken): (i64, bool) = sqlx::query_as(
        "SELECT count(*), COALESCE(bool_or(language = $2), false) FROM video_subtitles WHERE video_id = $1",
    )
    .bind(video.id)
    .bind(&language)
    .fetch_one(&core.db)
    .await?;
    ensure!(!taken, already_exists, "SUBTITLE_LANGUAGE_EXISTS", "this video already has a track in that language");
    ensure!(
        count < MAX_TRACKS,
        precondition,
        "SUBTITLE_LIMIT_REACHED",
        "a video can have at most {MAX_TRACKS} subtitle tracks"
    );
    let parsed = load(core, video.owner_id, source).await?;

    let subtitle_id = new_id();
    let vtt = parsed.to_vtt();
    let key = object_key(video.id, subtitle_id, &vtt);
    store(core, &key, vtt).await?;
    let mut tx = core.db.begin().await?;
    if is_default {
        sqlx::query("UPDATE video_subtitles SET is_default = false WHERE video_id = $1 AND is_default")
            .bind(video.id)
            .execute(&mut *tx)
            .await?;
    }
    let inserted = sqlx::query(
        "INSERT INTO video_subtitles (id, video_id, language, label, object_key, is_default, original_format, cue_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
    )
    .bind(subtitle_id)
    .bind(video.id)
    .bind(&language)
    .bind(&label)
    .bind(&key)
    .bind(is_default)
    .bind(parsed.format)
    .bind(parsed.cues.len() as i32)
    .execute(&mut *tx)
    .await
    .map_err(language_exists);
    if let Err(error) = inserted {
        drop(tx);
        let _ = core.storage.delete(Bucket::Media, &key).await;
        return Err(error);
    }
    tx.commit().await?;
    Ok(find(core, subtitle_id).await?.to_proto(core))
}

/// Changes of a track; `None` leaves a field as it is.
#[derive(Debug, Default)]
pub struct SubtitleEdit {
    pub language: Option<String>,
    pub label: Option<String>,
    pub is_default: Option<bool>,
    pub source: Option<Source>,
}

pub async fn update(core: &Core, owner_id: Uuid, track: &SubtitleRow, edit: SubtitleEdit) -> AppResult<SubtitleTrack> {
    let language = edit.language.as_deref().map(validate::subtitle_language).transpose()?;
    let label = match &edit.label {
        Some(label) => Some(validate::subtitle_label(label, language.as_deref().unwrap_or(&track.language))?),
        None => None,
    };
    let content = match edit.source {
        Some(source) => {
            let parsed = load(core, owner_id, source).await?;
            let vtt = parsed.to_vtt();
            let key = object_key(track.video_id, track.id, &vtt);
            if key != track.object_key {
                store(core, &key, vtt).await?;
            }
            Some((key, parsed))
        }
        None => None,
    };

    let mut tx = core.db.begin().await?;
    if edit.is_default == Some(true) {
        sqlx::query("UPDATE video_subtitles SET is_default = false WHERE video_id = $1 AND is_default AND id <> $2")
            .bind(track.video_id)
            .bind(track.id)
            .execute(&mut *tx)
            .await?;
    }
    let updated = sqlx::query(
        "UPDATE video_subtitles SET language = COALESCE($2, language), label = COALESCE($3, label),
                is_default = COALESCE($4, is_default), object_key = COALESCE($5, object_key),
                original_format = COALESCE($6, original_format), cue_count = COALESCE($7, cue_count)
         WHERE id = $1",
    )
    .bind(track.id)
    .bind(&language)
    .bind(&label)
    .bind(edit.is_default)
    .bind(content.as_ref().map(|(key, _)| key))
    .bind(content.as_ref().map(|(_, parsed)| parsed.format))
    .bind(content.as_ref().map(|(_, parsed)| parsed.cues.len() as i32))
    .execute(&mut *tx)
    .await
    .map_err(language_exists);
    if let Err(error) = updated {
        drop(tx);
        if let Some((key, _)) = content.as_ref().filter(|(key, _)| *key != track.object_key) {
            let _ = core.storage.delete(Bucket::Media, key).await;
        }
        return Err(error);
    }
    tx.commit().await?;
    // The previous file is no longer referenced.
    if content.as_ref().is_some_and(|(key, _)| *key != track.object_key)
        && let Err(error) = core.storage.delete(Bucket::Media, &track.object_key).await
    {
        tracing::warn!(key = %track.object_key, %error, "could not delete a replaced subtitle file");
    }
    Ok(find(core, track.id).await?.to_proto(core))
}

pub async fn delete(core: &Core, track: &SubtitleRow) -> AppResult<()> {
    sqlx::query("DELETE FROM video_subtitles WHERE id = $1").bind(track.id).execute(&core.db).await?;
    if let Err(error) = core.storage.delete(Bucket::Media, &track.object_key).await {
        tracing::warn!(key = %track.object_key, %error, "could not delete a subtitle file");
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn timings_are_read_in_both_dialects() {
        let vtt = parse(
            b"WEBVTT

01:02.500 --> 1:00:00.250
x

100:59:59.000 --> 100:59:59.999
y
",
        )
        .unwrap();
        let times: Vec<(u64, u64)> = vtt.cues.iter().map(|cue| (cue.start_ms, cue.end_ms)).collect();
        assert_eq!(times, [(62_500, 3_600_250), (363_599_000, 363_599_999)]);
        let srt = parse(
            b"1
00:00:01,000 --> 01:02:03,004
x
",
        )
        .unwrap();
        assert_eq!((srt.cues[0].start_ms, srt.cues[0].end_ms), (1000, 3_723_004));
        assert!(srt.to_vtt().contains("00:01.000 --> 01:02:03.004"));
        // Malformed timings are not cues (WebVTT skips them, as browsers do).
        for bad in ["00:60:00.000", "00:00:61.000", "a:b:c", "00:00:01.0000", "00:00:01.", "1"] {
            let file = format!(
                "WEBVTT

{bad} --> 00:01:00.000
x
"
            );
            assert_eq!(parse(file.as_bytes()).unwrap_err().reason, "SUBTITLE_INVALID", "{bad}");
        }
    }

    #[test]
    fn webvtt_is_normalized() {
        let source = "\u{feff}WEBVTT - made by hand\r\n\r\nNOTE a comment\r\nover two lines\r\n\r\nSTYLE\r\n::cue { color: red }\r\n\r\n\
                      intro\r\n00:05.000 --> 00:07.500 line:0 align:start\r\n<v とく>こんにちは!\r\n二行目\r\n\r\n\
                      00:00:01.000 --> 00:00:02.000 bad{settings}\r\nfirst\r\n";
        let parsed = parse(source.as_bytes()).unwrap();
        assert_eq!(parsed.format, FORMAT_VTT);
        assert_eq!(
            parsed.to_vtt(),
            "WEBVTT\n\n00:01.000 --> 00:02.000\nfirst\n\n00:05.000 --> 00:07.500 line:0 align:start\n<v とく>こんにちは!\n二行目\n"
        );
    }

    #[test]
    fn srt_is_converted() {
        let source = "1\n00:00:01,000 --> 00:00:03,200\n{\\an8}<font color=\"#fff\">Hello</font> <i>there</i>\n\n\n2\n00:00:04,000 --> 00:00:05,000 X1:0 X2:10\nan arrow --> here\n";
        let parsed = parse(source.as_bytes()).unwrap();
        assert_eq!(parsed.format, FORMAT_SRT);
        assert_eq!(
            parsed.to_vtt(),
            "WEBVTT\n\n00:01.000 --> 00:03.200\nHello <i>there</i>\n\n00:04.000 --> 00:05.000\nan arrow → here\n"
        );
        // What comes out is itself valid WebVTT with the same cues.
        let again = parse(parsed.to_vtt().as_bytes()).unwrap();
        assert_eq!((again.format, again.cues.len()), (FORMAT_VTT, 2));
        assert_eq!(again.cues, parsed.cues);
    }

    #[test]
    fn broken_files_are_rejected_with_reasons() {
        let reason = |bytes: &[u8]| parse(bytes).unwrap_err().reason;
        assert_eq!(reason(b"just some text"), "SUBTITLE_INVALID");
        assert_eq!(reason(b"WEBVTT\n\n"), "SUBTITLE_INVALID");
        assert_eq!(reason(b"WEBVTT\n\n00:00:05.000 --> 00:00:01.000\nbackwards\n"), "SUBTITLE_INVALID");
        assert_eq!(reason(b"WEBVTT\n\nid\nnot a timing\ntext\n"), "SUBTITLE_INVALID");
        assert_eq!(reason(b"1\n00:00:01,000 -> 00:00:02,000\nwrong arrow\n"), "SUBTITLE_INVALID");
        assert_eq!(reason(&[0xff, 0xfe, 0x00]), "SUBTITLE_INVALID");
        assert_eq!(reason(&vec![b'a'; MAX_BYTES + 1]), "SUBTITLE_TOO_LARGE");
        // "WEBVTTX" is not the WebVTT signature.
        assert_eq!(reason(b"WEBVTTX\n\n00:00:01.000 --> 00:00:02.000\nx\n"), "SUBTITLE_INVALID");
    }

    #[test]
    fn cues_without_text_are_dropped_and_the_rest_sorted() {
        let parsed = parse(b"WEBVTT\n\n00:00:09.000 --> 00:00:10.000\nlast\n\n00:00:03.000 --> 00:00:04.000\n\n00:00:01.000 --> 00:00:02.000\nfirst\n").unwrap();
        assert_eq!(parsed.cues.iter().map(|cue| cue.text.as_str()).collect::<Vec<_>>(), vec!["first", "last"]);
    }

    #[test]
    fn object_keys_change_with_the_content() {
        let (video, track) = (Uuid::now_v7(), Uuid::now_v7());
        let a = object_key(video, track, "WEBVTT\n\na");
        assert!(a.starts_with(&object_prefix(video)) && a.ends_with(".vtt"));
        assert_ne!(a, object_key(video, track, "WEBVTT\n\nb"));
    }
}
