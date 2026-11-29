//! The page's content security policy in a release build, made for the
//! server of that build (`VITE_TOKULY_URL`, as the front end reads it, default
//! `http://localhost:3000`): its connections go to that origin and nowhere
//! else, the API and the realtime WebSocket alike. A server on this machine
//! (development) may sit on several ports, so any local port is allowed then.
//! `build.rs` puts it into the app's configuration; `tauri dev` keeps the
//! broad `devCsp` of `tauri.conf.json`.

/// The server the front end of this build talks to, when nothing names one.
pub const DEFAULT_SERVER: &str = "http://localhost:3000";

/// The origin of `server` and its WebSocket counterpart: `https://tokuly.example`, `wss://tokuly.example`.
fn origins(server: &str) -> Result<(String, String), String> {
    let (scheme, rest) = server.split_once("://").ok_or_else(|| format!("not a server URL: {server}"))?;
    let host = rest.split(['/', '?', '#']).next().unwrap_or_default();
    let socket = match scheme {
        "https" => "wss",
        "http" => "ws",
        _ => return Err(format!("not an http(s) server: {server}")),
    };
    if !is_host(host) {
        return Err(format!("not a server origin: {server}"));
    }
    Ok((format!("{scheme}://{host}"), format!("{socket}://{host}")))
}

/// Whether `host` is a host name or IPv4 address with an optional port, and
/// nothing else. It goes into the policy as it is: a `*`, any whitespace (a
/// tab, a line break) or a `;` would widen or end the directive.
fn is_host(host: &str) -> bool {
    let (name, port) = match host.rsplit_once(':') {
        Some((name, port)) => (name, Some(port)),
        None => (host, None),
    };
    let label = |label: &str| {
        (1..=63).contains(&label.len())
            && label.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-')
            && !label.starts_with('-')
            && !label.ends_with('-')
    };
    let digits = |port: &str| (1..=5).contains(&port.len()) && port.bytes().all(|b| b.is_ascii_digit());
    name.split('.').all(label) && port.is_none_or(digits)
}

/// Whether `origin` is this machine.
fn is_local(origin: &str) -> bool {
    let host = origin.split_once("://").map_or(origin, |(_, host)| host);
    let name = host.rsplit_once(':').map_or(host, |(name, _)| name);
    name == "localhost" || name == "127.0.0.1"
}

/// The policy for a release talking to `server`.
pub fn release_csp(server: &str) -> Result<String, String> {
    let (origin, socket) = origins(server.trim())?;
    let local =
        if is_local(&origin) { " http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*" } else { "" };
    Ok(format!(
        "default-src 'self'; connect-src 'self' ipc: http://ipc.localhost {origin} {socket}{local}; \
         img-src 'self' data: blob: https: http://localhost:* http://127.0.0.1:*; \
         style-src 'self' 'unsafe-inline'; font-src 'self' data:"
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The `connect-src` directive of the policy for `server`.
    fn connect(server: &str) -> String {
        let csp = release_csp(server).unwrap();
        csp.split("; ").find(|directive| directive.starts_with("connect-src")).unwrap().to_owned()
    }

    #[test]
    fn a_server_on_the_internet_is_the_only_place_to_connect_to() {
        assert_eq!(
            connect("https://tokuly.example/"),
            "connect-src 'self' ipc: http://ipc.localhost https://tokuly.example wss://tokuly.example"
        );
        assert!(!connect("https://localhost.example").contains("localhost:*"));
    }

    #[test]
    fn a_server_on_this_machine_may_use_any_local_port() {
        assert_eq!(
            connect(DEFAULT_SERVER),
            "connect-src 'self' ipc: http://ipc.localhost http://localhost:3000 ws://localhost:3000 \
             http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*"
        );
    }

    #[test]
    fn refuses_what_is_not_a_server() {
        for server in [
            "",
            "tokuly.example",
            "file:///etc",
            "https://",
            "https://a b",
            "https://x; script-src *",
            // What would widen the directive: a wildcard, or another source after whitespace.
            "https://*",
            "https://*.example",
            "https://tokuly.example\t*",
            "https://tokuly.example\nhttps:",
            "https://tokuly.example,https://evil.example",
            "https://tokuly.example:*",
            "https://tokuly.example.",
            "https://[::1]:3000",
        ] {
            assert!(release_csp(server).is_err(), "{server:?}");
        }
    }
}
