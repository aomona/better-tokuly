//! The session's refresh token in the OS keychain, one entry per server the
//! studio signs in to. Only this token is kept, and only here: never in a
//! file, never in the webview's storage. The access token lives in memory.

/// The keychain service every entry of the studio is filed under.
const SERVICE: &str = "jp.tokuly.studio";

/// The entry for `server` (the origin the person chose), so that each server
/// keeps its own session and switching back finds it.
fn entry(server: &str) -> Result<keyring::Entry, String> {
    if !(server.starts_with("https://") || server.starts_with("http://")) || server.len() > 200 {
        return Err("not a server origin".to_owned());
    }
    keyring::Entry::new(SERVICE, server).map_err(|error| error.to_string())
}

/// The refresh token kept for `server`, if any.
#[tauri::command]
pub fn read_refresh_token(server: String) -> Result<Option<String>, String> {
    match entry(&server)?.get_password() {
        Ok(token) => Ok(Some(token)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(error) => Err(error.to_string()),
    }
}

/// Keeps `token` for `server`, replacing the one before (refresh tokens rotate).
#[tauri::command]
pub fn keep_refresh_token(server: String, token: String) -> Result<(), String> {
    entry(&server)?.set_password(&token).map_err(|error| error.to_string())
}

/// Forgets the token of `server` (signed out, or the server ended the session).
#[tauri::command]
pub fn forget_refresh_token(server: String) -> Result<(), String> {
    match entry(&server)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(error) => Err(error.to_string()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn refuses_anything_but_an_origin() {
        assert!(read_refresh_token("file:///etc/passwd".to_owned()).is_err());
        assert!(read_refresh_token(format!("https://{}", "a".repeat(300))).is_err());
    }

    /// Needs a Secret Service (a desktop session); `cargo test -- --ignored`.
    #[test]
    #[ignore]
    fn keeps_rotates_and_forgets_a_token() {
        let _serial = crate::SERIAL.lock().unwrap_or_else(|poisoned| poisoned.into_inner());
        let server = "http://keychain-test.invalid".to_owned();
        keep_refresh_token(server.clone(), "first".to_owned()).unwrap();
        keep_refresh_token(server.clone(), "rotated".to_owned()).unwrap();
        assert_eq!(read_refresh_token(server.clone()).unwrap().as_deref(), Some("rotated"));
        forget_refresh_token(server.clone()).unwrap();
        forget_refresh_token(server.clone()).unwrap();
        assert_eq!(read_refresh_token(server).unwrap(), None);
    }
}
