//! What a dotLottie stamp may unpack to. A `.lottie` file is a ZIP archive
//! (a `manifest.json`, the animations' JSON, their images) that every viewer's
//! app unpacks, so a small upload that unpacks to gigabytes (a zip bomb)
//! would exhaust the memory of every tab that shows it. The archive is read
//! with the `zip` crate: its central directory first (entry count, declared
//! sizes), then every entry is unpacked into nothing through a capped reader,
//! since the declared sizes are the uploader's word. The archive must also
//! read the same to every unzipper: local headers that agree with the
//! central directory, no entries hidden from it or overlapping, no
//! duplicate names, and no name that points outside the archive (`../`).
use std::io::{self, Cursor, Read};

use zip::ZipArchive;

/// Most entries an archive may hold (a manifest, a few animations, their images).
const MAX_ENTRIES: usize = 64;
/// Most bytes all entries may unpack to together.
const MAX_UNPACKED_BYTES: u64 = 16 * 1024 * 1024;
/// Most bytes one animation's JSON may unpack to: what a player parses at once.
const MAX_ANIMATION_BYTES: u64 = 8 * 1024 * 1024;
/// Most times larger the unpacked entries may be than the archive. Lottie
/// JSON packs well, but not by more than this; bombs pack by thousands.
const MAX_RATIO: u64 = 50;

/// Why an archive is refused.
#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) enum Refused {
    /// Not a ZIP with a `manifest.json`, or not readable as one.
    NotDotLottie,
    /// Unpacks to more than a stamp may (what is too large).
    TooLarge(&'static str),
}

/// Checks a dotLottie archive and everything it unpacks to.
pub(crate) fn check(bytes: &[u8]) -> Result<(), Refused> {
    let mut archive = ZipArchive::new(Cursor::new(bytes)).map_err(|_| Refused::NotDotLottie)?;
    // An app that reads the local headers in order (a streaming unzipper)
    // would otherwise unpack what the checks below never see.
    archive.validate_header_consistency().map_err(|_| Refused::NotDotLottie)?;
    if archive.index_for_name("manifest.json").is_none() {
        return Err(Refused::NotDotLottie);
    }
    if archive.len() > MAX_ENTRIES {
        return Err(Refused::TooLarge("the archive has too many files"));
    }
    let allowed = MAX_UNPACKED_BYTES.min((bytes.len() as u64).saturating_mul(MAX_RATIO));
    // What the central directory declares, to refuse the obvious at once
    // (unknown when entries were written with data descriptors).
    if archive.decompressed_size().is_some_and(|declared| declared > u128::from(allowed)) {
        return Err(Refused::TooLarge("the archive unpacks to too much"));
    }
    // What the entries really unpack to.
    let mut unpacked = 0u64;
    for index in 0..archive.len() {
        let entry = archive.by_index(index).map_err(|_| Refused::NotDotLottie)?;
        let name = entry.name().map_err(|_| Refused::NotDotLottie)?;
        if entry.enclosed_name().is_none() || name.starts_with('/') || name.contains('\\') {
            return Err(Refused::NotDotLottie);
        }
        let json = name.ends_with(".json");
        let limit = if json { MAX_ANIMATION_BYTES } else { allowed };
        let cap = limit.min(allowed - unpacked);
        let size = io::copy(&mut entry.take(cap + 1), &mut io::sink()).map_err(|_| Refused::NotDotLottie)?;
        if size > cap {
            return Err(Refused::TooLarge(if size > limit && limit < allowed {
                "an animation is too large"
            } else {
                "the archive unpacks to too much"
            }));
        }
        unpacked += size;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use std::io::Write as _;

    use zip::{ZipWriter, write::SimpleFileOptions};

    use super::*;

    const WAVE: &[u8] = include_bytes!("../tests/fixtures/lottie/wave.lottie");
    /// 200 MiB of one animation, packed into 200 KB.
    const BOMB: &[u8] = include_bytes!("../tests/fixtures/lottie/bomb.lottie");
    /// A 30 MiB entry whose headers say 1 KiB.
    const LYING: &[u8] = include_bytes!("../tests/fixtures/lottie/lying-sizes.lottie");

    /// Bytes that do not pack (xorshift).
    fn noise(len: usize) -> Vec<u8> {
        let mut state = 0x2545_f491_4f6c_dd1du64;
        (0..len)
            .map(|_| {
                state ^= state << 13;
                state ^= state >> 7;
                state ^= state << 17;
                state as u8
            })
            .collect()
    }

    fn archive(entries: &[(&str, Vec<u8>)]) -> Vec<u8> {
        let mut zip = ZipWriter::new(Cursor::new(Vec::new()));
        for (name, data) in entries {
            zip.start_file(*name, SimpleFileOptions::default()).unwrap();
            zip.write_all(data).unwrap();
        }
        zip.finish().unwrap().into_inner()
    }

    #[test]
    fn a_dot_lottie_animation_passes() {
        assert_eq!(check(WAVE), Ok(()));
        let images = archive(&[
            ("manifest.json", b"{}".to_vec()),
            ("animations/a.json", br#"{"v":"5.7.4","layers":[]}"#.repeat(200)),
            // Image data barely packs.
            ("images/a.png", noise(100_000)),
        ]);
        assert_eq!(check(&images), Ok(()));
    }

    #[test]
    fn what_is_not_a_dot_lottie_is_refused() {
        assert_eq!(check(b"PK\x03\x04....manifest.json...."), Err(Refused::NotDotLottie));
        assert_eq!(check(b"manifest.json"), Err(Refused::NotDotLottie));
        assert_eq!(check(&archive(&[("other.json", b"{}".to_vec())])), Err(Refused::NotDotLottie));
        // Names that leave the archive.
        for name in ["../a.json", "/etc/a.json", "images\\..\\..\\a.png"] {
            let outside = archive(&[("manifest.json", b"{}".to_vec()), (name, b"{}".to_vec())]);
            assert_eq!(check(&outside), Err(Refused::NotDotLottie), "{name}");
        }
        // Two entries of one name: unzippers disagree on which one counts.
        let mut twice = archive(&[("manifest.json", b"{}".to_vec()), ("manifesX.json", b"{}".to_vec())]);
        for at in 0..twice.len() - 8 {
            if &twice[at..at + 8] == b"manifesX" {
                twice[at + 7] = b't';
            }
        }
        assert_eq!(check(&twice), Err(Refused::NotDotLottie));
    }

    #[test]
    fn zip_bombs_are_refused() {
        assert_eq!(check(BOMB), Err(Refused::TooLarge("the archive unpacks to too much")));
        // Its headers lie, the data does not: the read finds it.
        assert_ne!(check(LYING), Ok(()));
    }

    #[test]
    fn every_limit_is_its_own() {
        let many: Vec<(String, Vec<u8>)> = (0..=MAX_ENTRIES).map(|n| (format!("images/{n}.png"), vec![1])).collect();
        let mut entries: Vec<(&str, Vec<u8>)> = vec![("manifest.json", b"{}".to_vec())];
        entries.extend(many.iter().map(|(name, data)| (name.as_str(), data.clone())));
        assert_eq!(check(&archive(&entries)), Err(Refused::TooLarge("the archive has too many files")));

        // Packs 1000 to 1: under the size limits, over the ratio.
        let packed_well = archive(&[("manifest.json", b"{}".to_vec()), ("images/a.png", vec![0; 4 * 1024 * 1024])]);
        assert!(packed_well.len() < 64 * 1024);
        assert_eq!(check(&packed_well), Err(Refused::TooLarge("the archive unpacks to too much")));

        // Random bytes do not pack: a 10 MiB animation stays as large.
        let big = archive(&[("manifest.json", b"{}".to_vec()), ("animations/a.json", noise(10 * 1024 * 1024))]);
        assert_eq!(check(&big), Err(Refused::TooLarge("an animation is too large")));
    }
}
