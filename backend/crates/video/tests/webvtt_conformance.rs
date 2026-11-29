//! The W3C web-platform-tests for the WebVTT file parser, run against the
//! parser subtitles are read with (servo-webvtt). The files are in
//! `tests/wpt/webvtt-file-parsing` (see its README).
//!
//! Each `.test` file states its expectations as JavaScript. The assertions
//! of the form `assert_equals(cues.length, n)` and
//! `assert_equals(cues[i].<attribute>, <literal>)` are checked here; other
//! assertions (inside loops over many cues, about regions or style sheets)
//! are not, and are counted. Region attributes are not checked: subtitles drop regions.
use std::{cell::RefCell, fs, path::Path};

use servo_webvtt::{
    IncrementalWebVTTParser, WebVttParserSink,
    cue::settings::{
        WebVttCue, WebVttLineAlignment, WebVttLineAndPositionSetting, WebVttPositionAlignment, WebVttSnapToLines,
        WebVttTextAlignment, WebVttWritingDirection,
    },
};

/// Tests whose checked assertions the parser does not meet yet, with why.
/// Each passing one must be taken off the list (the test says so).
const KNOWN_FAILURES: &[(&str, &str)] = &[];

#[derive(Default)]
struct Cues(RefCell<Vec<WebVttCue>>);

impl WebVttParserSink<()> for Cues {
    fn consume_cue(&self, _: &mut (), cue: WebVttCue) {
        self.0.borrow_mut().push(cue);
    }
}

/// The cues a browser would have for `file`: the specification's input
/// conversion (servo-webvtt leaves it to the caller), then its parser.
fn parse(file: &[u8]) -> Vec<WebVttCue> {
    let text = String::from_utf8_lossy(file).replace("\r\n", "\n").replace('\r', "\n").replace('\0', "\u{FFFD}");
    let mut parser = IncrementalWebVTTParser::new(Cues::default());
    // A file without the signature has no cues.
    if parser.parse_sync(&mut (), &text).is_err() {
        return Vec::new();
    }
    parser.sink.0.take()
}

#[derive(Debug, Clone, PartialEq)]
enum Value {
    Number(f64),
    Text(String),
    Bool(bool),
}

/// A JavaScript literal as the tests write them: a number, a quoted string
/// (`\n`, `\t`, `\\`, quotes and `\uXXXX` escapes) or a boolean.
fn literal(source: &str) -> Option<Value> {
    let source = source.trim();
    match source {
        "true" => return Some(Value::Bool(true)),
        "false" => return Some(Value::Bool(false)),
        _ => {}
    }
    let quote = source.chars().next()?;
    if quote != '\'' && quote != '"' {
        return source.parse().ok().map(Value::Number);
    }
    let inner = source.strip_prefix(quote)?.strip_suffix(quote)?;
    let mut out = String::new();
    let mut chars = inner.chars();
    while let Some(c) = chars.next() {
        if c != '\\' {
            out.push(c);
            continue;
        }
        match chars.next()? {
            'n' => out.push('\n'),
            't' => out.push('\t'),
            'u' => {
                let hex: String = chars.by_ref().take(4).collect();
                out.push(char::from_u32(u32::from_str_radix(&hex, 16).ok()?)?);
            }
            other => out.push(other),
        }
    }
    Some(Value::Text(out))
}

/// An attribute of a cue as the browser's `VTTCue` gives it.
fn attribute(cue: &WebVttCue, name: &str) -> Option<Value> {
    let setting = |setting: &WebVttLineAndPositionSetting| match setting {
        WebVttLineAndPositionSetting::Double(value) => Value::Number(*value),
        WebVttLineAndPositionSetting::Auto => Value::Text("auto".into()),
    };
    let text = |text: &str| Value::Text(text.to_owned());
    Some(match name {
        "id" => text(&cue.identifier),
        "text" => text(&cue.text),
        "startTime" => Value::Number(cue.start_time),
        "endTime" => Value::Number(cue.end_time),
        "vertical" => text(match cue.writing_direction {
            WebVttWritingDirection::Horizontal => "",
            WebVttWritingDirection::VerticalGrowingLeft => "rl",
            WebVttWritingDirection::VerticalGrowingRight => "lr",
        }),
        "align" => text(match cue.text_alignment {
            WebVttTextAlignment::Start => "start",
            WebVttTextAlignment::Center => "center",
            WebVttTextAlignment::End => "end",
            WebVttTextAlignment::Left => "left",
            WebVttTextAlignment::Right => "right",
        }),
        "line" => setting(&cue.line),
        "lineAlign" => text(match cue.line_alignment {
            WebVttLineAlignment::Start => "start",
            WebVttLineAlignment::Center => "center",
            WebVttLineAlignment::End => "end",
        }),
        "position" => setting(&cue.position),
        "positionAlign" => text(match cue.position_alignment {
            WebVttPositionAlignment::LineLeft => "line-left",
            WebVttPositionAlignment::Center => "center",
            WebVttPositionAlignment::LineRight => "line-right",
            WebVttPositionAlignment::Auto => "auto",
        }),
        "size" => Value::Number(cue.size.0),
        "snapToLines" => Value::Bool(cue.snap_to_lines == WebVttSnapToLines::Yes),
        _ => return None,
    })
}

/// The first argument of an `assert_equals(` call and the second, without a
/// trailing message argument.
fn arguments(line: &str) -> Option<(&str, &str)> {
    let args = line.trim().strip_prefix("assert_equals(")?.strip_suffix(");")?;
    let (actual, expected) = args.split_once(", ")?;
    // `assert_equals(x, 7, 'message')`: a message after an unquoted value.
    let expected = match expected.chars().next() {
        Some('\'' | '"') => expected,
        _ => expected.split_once(", ").map_or(expected, |(value, _)| value),
    };
    Some((actual, expected))
}

/// Checks one test: its mismatches, how many assertions were checked and
/// how many not (inside loops, about regions or style sheets).
fn run(test: &str, file: &[u8]) -> (Vec<String>, usize, usize) {
    let (assertions, _) = test.split_once("\n===\n").expect("a .test file has its file after ===");
    let cues = parse(file);
    let (mut failures, mut checked, mut unchecked) = (Vec::new(), 0, 0);
    // The first line names the test; `<link>` headers and comments say nothing.
    for line in assertions.lines().skip(1) {
        let line = line.trim();
        // Only assertions count; the rest is the JavaScript around them.
        if !line.starts_with("assert") {
            continue;
        }
        let Some((actual, expected)) = arguments(line) else {
            unchecked += 1;
            continue;
        };
        let found = if actual == "cues.length" {
            Some(Value::Number(cues.len() as f64))
        } else if let Some((index, name)) =
            actual.strip_prefix("cues[").and_then(|rest| rest.split_once("].")).filter(|(_, name)| *name != "region")
        {
            // `cues[index]` inside a loop is not read here.
            let Ok(index) = index.parse::<usize>() else {
                unchecked += 1;
                continue;
            };
            match cues.get(index) {
                Some(cue) => attribute(cue, name),
                None => {
                    failures.push(format!("{line}: there is no cue {index}"));
                    continue;
                }
            }
        } else {
            None
        };
        match (found, literal(expected)) {
            (Some(found), Some(expected)) if found == expected => checked += 1,
            (Some(found), Some(expected)) => failures.push(format!("{line}: got {found:?}, want {expected:?}")),
            _ => unchecked += 1,
        }
    }
    (failures, checked, unchecked)
}

#[test]
fn the_web_platform_tests_for_webvtt_parsing() {
    let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/wpt/webvtt-file-parsing");
    let mut tests: Vec<_> = fs::read_dir(&dir)
        .unwrap()
        .map(|entry| entry.unwrap().path())
        .filter(|path| path.extension().is_some_and(|ext| ext == "test"))
        .collect();
    tests.sort();
    assert!(tests.len() >= 40, "the WPT files are there");
    let (mut report, mut checked_total, mut unchecked_total) = (Vec::new(), 0, 0);
    for path in &tests {
        let name = path.file_stem().unwrap().to_str().unwrap();
        let test = fs::read_to_string(path).unwrap();
        let file = fs::read(dir.join("vtt").join(format!("{name}.vtt"))).unwrap();
        let (failures, checked, unchecked) = run(&test, &file);
        checked_total += checked;
        unchecked_total += unchecked;
        let known = KNOWN_FAILURES.iter().any(|(known, _)| *known == name);
        match (failures.is_empty(), known) {
            (true, true) => report.push(format!("{name}: passes now, take it off KNOWN_FAILURES")),
            (false, false) => report.push(format!("{name}:\n  {}", failures.join("\n  "))),
            _ => {}
        }
    }
    assert!(report.is_empty(), "{}", report.join("\n"));
    println!("{checked_total} assertions checked, {unchecked_total} not (loops, regions, style sheets)");
    // A change that silently stops reading the tests fails here.
    assert!(checked_total >= 110, "only {checked_total} assertions checked");
}

#[test]
fn literals_are_read_as_javascript_writes_them() {
    assert_eq!(literal("'a\\nb'"), Some(Value::Text("a\nb".into())));
    assert_eq!(literal("\"\\uFFFD x\""), Some(Value::Text("\u{FFFD} x".into())));
    assert_eq!(literal("216001"), Some(Value::Number(216_001.0)));
    assert_eq!(literal("0.5"), Some(Value::Number(0.5)));
    assert_eq!(literal("true"), Some(Value::Bool(true)));
    assert_eq!(arguments("assert_equals(cues.length, 7, 'msg');"), Some(("cues.length", "7")));
    assert_eq!(arguments("assert_equals(cues[0].id, 'a, b');"), Some(("cues[0].id", "'a, b'")));
}
