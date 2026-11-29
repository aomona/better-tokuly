//! RSA keys: the ones accounts here sign their deliveries with, and the
//! ones other servers' signatures are checked against.
//!
//! RSA-SHA256 (PKCS#1 v1.5) with 2048-bit keys, because that is what every
//! ActivityPub server checks. The keys are `actpub-httpsig`'s, which signs
//! and verifies with aws-lc (constant time). A private key is stored only
//! sealed with the server secret (`tokuly_core::keys::Keys::seal`,
//! rewritten by `tokuly rekey`).
use actpub_httpsig::{RsaBits, RsaPublicKey, RsaSigningKey, VerifyingKey};
use aws_lc_rs::encoding::{AsDer, PublicKeyX509Der};
use base64::{Engine as _, engine::general_purpose::STANDARD};

/// The labels private keys are sealed with.
pub const ACCOUNT_KEY_LABEL: &str = "federation/account-key";
pub const INSTANCE_KEY_LABEL: &str = "federation/instance-key";

/// The longest public key accepted from another server (8192 bits, as PEM).
const MAX_PEM_BYTES: usize = 4096;

/// A private key and its public half as PEM.
pub struct SigningKey {
    key: actpub_httpsig::SigningKey,
}

impl SigningKey {
    /// A fresh 2048-bit key.
    pub fn generate() -> anyhow::Result<Self> {
        let key =
            RsaSigningKey::generate(RsaBits::Rsa2048).map_err(|e| anyhow::anyhow!("RSA key generation failed: {e}"))?;
        Ok(Self { key: actpub_httpsig::SigningKey::Rsa(key) })
    }

    /// The key from its PKCS#8 DER form.
    pub fn from_pkcs8(der: &[u8]) -> anyhow::Result<Self> {
        let key = RsaSigningKey::from_pkcs8_der(der).map_err(|e| anyhow::anyhow!("not an RSA key: {e}"))?;
        Ok(Self { key: actpub_httpsig::SigningKey::Rsa(key) })
    }

    fn rsa(&self) -> &RsaSigningKey {
        match &self.key {
            actpub_httpsig::SigningKey::Rsa(key) => key,
            // Only RSA keys are made or read here.
            _ => unreachable!("an RSA key"),
        }
    }

    /// The private key as PKCS#8 DER, for sealing.
    pub fn to_pkcs8(&self) -> anyhow::Result<Vec<u8>> {
        Ok(self.rsa().to_pkcs8_der().to_vec())
    }

    /// The public key as an X.509 SubjectPublicKeyInfo PEM
    /// (`-----BEGIN PUBLIC KEY-----`), the form actors publish.
    pub fn public_key_pem(&self) -> anyhow::Result<String> {
        Ok(pem("PUBLIC KEY", self.rsa().public_key().as_spki_der()))
    }

    /// The key as the signing library takes it.
    pub(crate) fn signer(&self) -> &actpub_httpsig::SigningKey {
        &self.key
    }

    /// RSASSA-PKCS1-v1_5 with SHA-256 over `message`, in base64.
    pub fn sign(&self, message: &[u8]) -> anyhow::Result<String> {
        let signature = self.key.sign(message).map_err(|e| anyhow::anyhow!("RSA signing failed: {e}"))?;
        Ok(STANDARD.encode(signature))
    }
}

/// The key in `public_key_pem` (SubjectPublicKeyInfo or PKCS#1
/// `RSA PUBLIC KEY`, 2048 to 8192 bits) as the signing library checks
/// signatures with it; `None` for anything else.
pub fn verifying_key(public_key_pem: &str) -> Option<VerifyingKey> {
    // aws-lc reads both encodings (RFC 5280 and RFC 8017) and writes SPKI,
    // the one form the library takes.
    let key = aws_lc_rs::rsa::PublicKey::from_der(&pem_der(public_key_pem)?).ok()?;
    let spki: PublicKeyX509Der<'_> = key.as_der().ok()?;
    RsaPublicKey::from_spki_der(spki.as_ref()).ok().map(VerifyingKey::Rsa)
}

/// Whether `signature` (base64) is the RSA-SHA256 signature of `message`
/// under the public key in `public_key_pem` (see [`verifying_key`]).
pub fn verify(public_key_pem: &str, message: &[u8], signature: &str) -> bool {
    let (Some(key), Ok(signature)) = (verifying_key(public_key_pem), STANDARD.decode(signature.trim())) else {
        return false;
    };
    key.verify(message, &signature).is_ok()
}

/// Whether `text` is a public key [`verify`] can use.
pub fn is_usable_public_key(text: &str) -> bool {
    verifying_key(text).is_some()
}

/// `der` as PEM with `label`, lines of 64 ending in `\n` (as OpenSSL writes it).
fn pem(label: &str, der: &[u8]) -> String {
    pem::encode_config(&pem::Pem::new(label, der), pem::EncodeConfig::new().set_line_ending(pem::LineEnding::LF))
}

/// The DER inside a PEM public key; `None` for anything else.
fn pem_der(text: &str) -> Option<Vec<u8>> {
    if text.len() > MAX_PEM_BYTES {
        return None;
    }
    let text = text.trim();
    let parsed = pem::parse(text).ok()?;
    let tag = parsed.tag();
    // The PEM and nothing else, as before the library read it: the library
    // also skips text before the first block and after it, and takes
    // RFC 1421 headers (`Proc-Type: 4,ENCRYPTED`).
    let alone = text.starts_with(&format!("-----BEGIN {tag}-----"))
        && text.ends_with(&format!("-----END {tag}-----"))
        && text.matches("-----").count() == 4
        && parsed.headers().iter().next().is_none();
    (alone && matches!(tag, "PUBLIC KEY" | "RSA PUBLIC KEY")).then(|| parsed.into_contents())
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;

    /// A 2048-bit key made with `openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048`,
    /// for known-answer tests.
    pub const OPENSSL_PRIVATE_KEY: &str = include_str!("../tests/fixtures/openssl-key.pem");
    pub const OPENSSL_PUBLIC_KEY: &str = include_str!("../tests/fixtures/openssl-key.pub.pem");

    pub fn openssl_key() -> SigningKey {
        let parsed = pem::parse(OPENSSL_PRIVATE_KEY).expect("a PEM");
        assert_eq!(parsed.tag(), "PRIVATE KEY");
        SigningKey::from_pkcs8(parsed.contents()).unwrap()
    }

    #[test]
    fn signatures_match_openssl() {
        // printf '%s' 'tokuly federation test vector' | openssl dgst -sha256 -sign openssl-key.pem | base64 -w0
        let expected = include_str!("../tests/fixtures/openssl-signature.b64").trim();
        let key = openssl_key();
        // PKCS#1 v1.5 is deterministic: the same key and message give OpenSSL's bytes.
        assert_eq!(key.sign(b"tokuly federation test vector").unwrap(), expected);
        assert!(verify(OPENSSL_PUBLIC_KEY, b"tokuly federation test vector", expected));
        assert!(!verify(OPENSSL_PUBLIC_KEY, b"tokuly federation test vectoR", expected));
        // Our PEM of the public half is OpenSSL's.
        assert_eq!(key.public_key_pem().unwrap().trim(), OPENSSL_PUBLIC_KEY.trim());
    }

    #[test]
    fn a_fresh_key_survives_sealing_and_verifies() {
        let key = SigningKey::generate().unwrap();
        let again = SigningKey::from_pkcs8(&key.to_pkcs8().unwrap()).unwrap();
        let pem = key.public_key_pem().unwrap();
        assert!(is_usable_public_key(&pem));
        let signature = again.sign(b"hello").unwrap();
        assert!(verify(&pem, b"hello", &signature));
        // Someone else's key does not verify it.
        assert!(!verify(OPENSSL_PUBLIC_KEY, b"hello", &signature));
    }

    #[test]
    fn public_keys_are_read_however_they_are_wrapped() {
        // Windows line ends, the PKCS#1 label: still the key; a private key is not a public one.
        assert!(is_usable_public_key(&OPENSSL_PUBLIC_KEY.replace('\n', "\r\n")));
        let spki = pem_der(OPENSSL_PUBLIC_KEY).unwrap();
        let pkcs1 = pem("RSA PUBLIC KEY", aws_lc_rs::rsa::PublicKey::from_der(&spki).unwrap().as_ref());
        assert!(is_usable_public_key(&pkcs1));
        assert!(!is_usable_public_key(OPENSSL_PRIVATE_KEY));
    }

    #[test]
    fn a_public_key_is_the_pem_alone() {
        // Text around it, a second block, or headers: not a key, as before.
        let key = OPENSSL_PUBLIC_KEY.trim();
        assert!(is_usable_public_key(&format!("\n {key} \n")));
        assert!(!is_usable_public_key(&format!("junk {key}")));
        assert!(!is_usable_public_key(&format!("{key} junk")));
        assert!(!is_usable_public_key(&format!("{key}\n{key}")));
        assert!(!is_usable_public_key(&format!("{}\n{key}", OPENSSL_PRIVATE_KEY.trim())));
        let with_headers = key.replacen("-----\n", "-----\nProc-Type: 4,ENCRYPTED\n\n", 1);
        assert!(!is_usable_public_key(&with_headers));
    }

    #[test]
    fn junk_is_no_key() {
        for junk in ["", "hello", "-----BEGIN PUBLIC KEY-----\n!!!\n-----END PUBLIC KEY-----", &"A".repeat(10_000)] {
            assert!(!is_usable_public_key(junk));
            assert!(!verify(junk, b"x", "AAAA"));
        }
        assert!(!verify(OPENSSL_PUBLIC_KEY, b"x", "not base64 at all"));
    }
}
