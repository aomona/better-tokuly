//! RSA keys: the ones accounts here sign their deliveries with, and the
//! ones other servers' signatures are checked against.
//!
//! RSA-SHA256 (PKCS#1 v1.5) with 2048-bit keys, because that is what every
//! ActivityPub server checks. aws-lc does the arithmetic (constant time).
//! A private key is stored only sealed with the server secret
//! (`tokuly_core::keys::Keys::seal`, rewritten by `tokuly rekey`).
use aws_lc_rs::{
    encoding::{AsDer, Pkcs8V1Der, PublicKeyX509Der},
    rand::SystemRandom,
    rsa::{KeyPair, KeySize},
    signature::{self, KeyPair as _, UnparsedPublicKey},
};
use base64::{Engine as _, engine::general_purpose::STANDARD};

/// The labels private keys are sealed with.
pub const ACCOUNT_KEY_LABEL: &str = "federation/account-key";
pub const INSTANCE_KEY_LABEL: &str = "federation/instance-key";

/// The longest public key accepted from another server (8192 bits, as PEM).
const MAX_PEM_BYTES: usize = 4096;

/// A private key and its public half as PEM.
pub struct SigningKey {
    pair: KeyPair,
}

impl SigningKey {
    /// A fresh 2048-bit key.
    pub fn generate() -> anyhow::Result<Self> {
        let pair = KeyPair::generate(KeySize::Rsa2048).map_err(|_| anyhow::anyhow!("RSA key generation failed"))?;
        Ok(Self { pair })
    }

    /// The key from its PKCS#8 DER form.
    pub fn from_pkcs8(der: &[u8]) -> anyhow::Result<Self> {
        let pair = KeyPair::from_pkcs8(der).map_err(|e| anyhow::anyhow!("not an RSA key: {e}"))?;
        Ok(Self { pair })
    }

    /// The private key as PKCS#8 DER, for sealing.
    pub fn to_pkcs8(&self) -> anyhow::Result<Vec<u8>> {
        let der: Pkcs8V1Der<'_> = self.pair.as_der().map_err(|_| anyhow::anyhow!("RSA key encoding failed"))?;
        Ok(der.as_ref().to_vec())
    }

    /// The public key as an X.509 SubjectPublicKeyInfo PEM
    /// (`-----BEGIN PUBLIC KEY-----`), the form actors publish.
    pub fn public_key_pem(&self) -> anyhow::Result<String> {
        let der: PublicKeyX509Der<'_> =
            self.pair.public_key().as_der().map_err(|_| anyhow::anyhow!("RSA public key encoding failed"))?;
        Ok(pem("PUBLIC KEY", der.as_ref()))
    }

    /// RSASSA-PKCS1-v1_5 with SHA-256 over `message`, in base64.
    pub fn sign(&self, message: &[u8]) -> anyhow::Result<String> {
        let mut signature = vec![0; self.pair.public_modulus_len()];
        self.pair
            .sign(&signature::RSA_PKCS1_SHA256, &SystemRandom::new(), message, &mut signature)
            .map_err(|_| anyhow::anyhow!("RSA signing failed"))?;
        Ok(STANDARD.encode(signature))
    }
}

/// Whether `signature` (base64) is the RSA-SHA256 signature of `message`
/// under the public key in `public_key_pem` (SubjectPublicKeyInfo or
/// PKCS#1 `RSA PUBLIC KEY`, 2048 to 8192 bits).
pub fn verify(public_key_pem: &str, message: &[u8], signature: &str) -> bool {
    let (Some(der), Ok(signature)) = (pem_der(public_key_pem), STANDARD.decode(signature.trim())) else {
        return false;
    };
    UnparsedPublicKey::new(&signature::RSA_PKCS1_2048_8192_SHA256, der).verify(message, &signature).is_ok()
}

/// Whether `text` is a public key [`verify`] can use.
pub fn is_usable_public_key(text: &str) -> bool {
    pem_der(text).is_some_and(|der| aws_lc_rs::rsa::PublicKey::from_der(&der).is_ok())
}

fn pem(label: &str, der: &[u8]) -> String {
    let body = STANDARD.encode(der);
    let mut out = format!("-----BEGIN {label}-----\n");
    for line in body.as_bytes().chunks(64) {
        out.push_str(std::str::from_utf8(line).expect("base64 is ASCII"));
        out.push('\n');
    }
    out.push_str(&format!("-----END {label}-----\n"));
    out
}

/// The DER inside a PEM public key; `None` for anything else.
fn pem_der(text: &str) -> Option<Vec<u8>> {
    if text.len() > MAX_PEM_BYTES {
        return None;
    }
    let text = text.trim();
    let label = ["PUBLIC KEY", "RSA PUBLIC KEY"]
        .into_iter()
        .find(|label| text.starts_with(&format!("-----BEGIN {label}-----")))?;
    let body =
        text.strip_prefix(&format!("-----BEGIN {label}-----"))?.strip_suffix(&format!("-----END {label}-----"))?;
    let compact: String = body.chars().filter(|c| !c.is_whitespace()).collect();
    STANDARD.decode(compact).ok()
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;

    /// A 2048-bit key made with `openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048`,
    /// for known-answer tests.
    pub const OPENSSL_PRIVATE_KEY: &str = include_str!("../tests/fixtures/openssl-key.pem");
    pub const OPENSSL_PUBLIC_KEY: &str = include_str!("../tests/fixtures/openssl-key.pub.pem");

    pub fn openssl_key() -> SigningKey {
        let text = OPENSSL_PRIVATE_KEY.trim();
        let body = text
            .strip_prefix("-----BEGIN PRIVATE KEY-----")
            .and_then(|rest| rest.strip_suffix("-----END PRIVATE KEY-----"))
            .expect("a PKCS#8 PEM");
        let compact: String = body.chars().filter(|c| !c.is_whitespace()).collect();
        SigningKey::from_pkcs8(&STANDARD.decode(compact).unwrap()).unwrap()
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
    fn junk_is_no_key() {
        for junk in ["", "hello", "-----BEGIN PUBLIC KEY-----\n!!!\n-----END PUBLIC KEY-----", &"A".repeat(10_000)] {
            assert!(!is_usable_public_key(junk));
            assert!(!verify(junk, b"x", "AAAA"));
        }
        assert!(!verify(OPENSSL_PUBLIC_KEY, b"x", "not base64 at all"));
    }
}
