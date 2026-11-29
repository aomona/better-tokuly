//! Which address a request really comes from.
//!
//! Requests usually arrive through the edge proxy, which names the client in
//! `X-Forwarded-For`. The header is only believed when the TCP peer is one of
//! our proxies: anyone else could write whatever they like into it, to dodge
//! a per-address limit or to exhaust somebody else's.
use std::net::{IpAddr, SocketAddr};

use ipnet::{IpNet, Ipv4Net, Ipv6Net};

/// Default for the trusted-proxy settings: loopback and the private ranges,
/// which covers an edge proxy on the same host or container network.
pub const DEFAULT_TRUSTED_PROXIES: &str = "127.0.0.0/8,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,fc00::/7";

/// What counts as one client: an IPv4 address itself, the /64 of an IPv6
/// address (one subscriber or device can use any address within its /64).
pub fn subscriber_of(address: IpAddr) -> IpAddr {
    match address.to_canonical() {
        IpAddr::V6(v6) => Ipv6Net::new_assert(v6, 64).network().into(),
        v4 => v4,
    }
}

/// An address range in CIDR notation (`10.0.0.0/8`, `fc00::/7`) or a single
/// address (`203.0.113.7`), host bits cleared. Addresses are compared in
/// canonical form, so an IPv4-mapped range is read as the IPv4 range it maps.
fn parse_network(text: &str) -> Result<IpNet, String> {
    let network = match text.parse::<IpAddr>() {
        Ok(address) => IpNet::from(address.to_canonical()),
        Err(_) => {
            let network = text.parse::<IpNet>().map_err(|_| format!("`{text}` is not an IP address or CIDR range"))?;
            // An IPv4-mapped address with a shorter prefix than /96 is no IPv4
            // range, and as an IPv6 one it would match no client (they are
            // compared in canonical form): refused, as before.
            if let IpNet::V6(v6) = network
                && v6.addr().to_ipv4_mapped().is_some()
                && v6.prefix_len() < 96
            {
                return Err(format!("`{text}` is an IPv4-mapped address with a prefix shorter than /96"));
            }
            network.trunc()
        }
    };
    if let IpNet::V6(v6) = network
        && let (Some(mapped), Some(prefix)) = (v6.addr().to_ipv4_mapped(), v6.prefix_len().checked_sub(96))
    {
        return Ok(Ipv4Net::new_assert(mapped, prefix).into());
    }
    Ok(network)
}

/// The proxies whose `X-Forwarded-For` header is believed.
#[derive(Debug)]
pub struct TrustedProxies(Vec<IpNet>);

impl TrustedProxies {
    /// Parses addresses and CIDR ranges; empty entries are skipped.
    pub fn parse(entries: &[String]) -> Result<Self, String> {
        entries
            .iter()
            .map(|entry| entry.trim())
            .filter(|entry| !entry.is_empty())
            .map(parse_network)
            .collect::<Result<_, _>>()
            .map(Self)
    }

    fn trusts(&self, address: IpAddr) -> bool {
        let address = address.to_canonical();
        self.0.iter().any(|network| network.contains(&address))
    }

    /// The client behind a connection from `peer` carrying this
    /// `X-Forwarded-For` header.
    ///
    /// Each proxy appends the address it received the request from, so the
    /// chain is read from the right: as long as the hop that vouches for an
    /// entry is ours, the entry is believed. The first address that is not
    /// one of our proxies is the client; whatever stands left of it was
    /// supplied by that client and means nothing.
    pub fn client_ip(&self, peer: IpAddr, forwarded_for: Option<&str>) -> IpAddr {
        let mut client = peer.to_canonical();
        for hop in forwarded_for.unwrap_or_default().rsplit(',') {
            if !self.trusts(client) {
                break;
            }
            let hop = hop.trim();
            // Some proxies add the port.
            let Ok(address) = hop.parse::<IpAddr>().or_else(|_| hop.parse::<SocketAddr>().map(|socket| socket.ip()))
            else {
                break;
            };
            client = address.to_canonical();
        }
        client
    }

    /// [`Self::client_ip`] of a request from `peer` with these headers.
    pub fn client_of(&self, peer: IpAddr, headers: &http::HeaderMap) -> IpAddr {
        self.client_ip(peer, forwarded_for(headers).as_deref())
    }
}

/// The `X-Forwarded-For` chain of a request: every field of that name, in
/// order. A proxy may add its entry as a field of its own after the one the
/// client sent; read alone, the first field would be the client's word.
fn forwarded_for(headers: &http::HeaderMap) -> Option<String> {
    let fields: Vec<&str> =
        headers.get_all("x-forwarded-for").iter().map(|value| value.to_str().unwrap_or_default()).collect();
    (!fields.is_empty()).then(|| fields.join(","))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ip(text: &str) -> IpAddr {
        text.parse().unwrap()
    }

    fn proxies(entries: &[&str]) -> TrustedProxies {
        TrustedProxies::parse(&entries.iter().map(|entry| entry.to_string()).collect::<Vec<_>>()).unwrap()
    }

    #[test]
    fn networks_match_their_range_only() {
        let private = proxies(&["10.0.0.0/8"]);
        assert!(private.trusts(ip("10.1.2.3")) && !private.trusts(ip("11.0.0.1")));
        // Host bits in the notation are ignored; a bare address is a range of one.
        assert_eq!(parse_network("10.9.9.9/8").unwrap(), parse_network("10.0.0.0/8").unwrap());
        let single = proxies(&["203.0.113.7"]);
        assert!(single.trusts(ip("203.0.113.7")) && !single.trusts(ip("203.0.113.8")));

        let unique_local = proxies(&["fc00::/7"]);
        assert!(unique_local.trusts(ip("fd12:3456::1")) && !unique_local.trusts(ip("2001:db8::1")));
        // Families never match each other, but an IPv4-mapped address is IPv4,
        // whether it is the one connecting or the one configured.
        assert!(!private.trusts(ip("::1")));
        assert!(private.trusts(ip("::ffff:10.1.2.3")));
        assert!(proxies(&["::ffff:10.0.0.0/104"]).trusts(ip("10.1.2.3")));
        assert!(proxies(&["::ffff:10.0.0.7"]).trusts(ip("10.0.0.7")));
        assert!(proxies(&["0.0.0.0/0"]).trusts(ip("8.8.8.8")));
        assert!(!proxies(&["::/0"]).trusts(ip("8.8.8.8")));

        for invalid in ["", "ten", "10.0.0.0/33", "fc00::/129", "10.0.0.0/x", "::ffff:10.0.0.0/95", "::ffff:0:0/64"] {
            assert!(parse_network(invalid).is_err(), "{invalid}");
        }
        assert!(TrustedProxies::parse(&["10.0.0.0/8".into(), "nonsense".into()]).is_err());
        assert!(TrustedProxies::parse(&[String::new()]).unwrap().0.is_empty());
    }

    #[test]
    fn one_subscriber_is_an_ipv4_address_or_an_ipv6_64() {
        assert_eq!(subscriber_of(ip("203.0.113.7")), ip("203.0.113.7"));
        assert_eq!(subscriber_of(ip("::ffff:203.0.113.7")), ip("203.0.113.7"));
        assert_eq!(subscriber_of(ip("2001:db8:1:2:aaaa::1")), ip("2001:db8:1:2::"));
        assert_ne!(subscriber_of(ip("2001:db8:1:3::1")), subscriber_of(ip("2001:db8:1:2::1")));
    }

    #[test]
    fn direct_clients_cannot_pick_their_address() {
        let trusted = proxies(&["10.0.0.0/8"]);
        assert_eq!(trusted.client_ip(ip("198.51.100.4"), None), ip("198.51.100.4"));
        assert_eq!(trusted.client_ip(ip("198.51.100.4"), Some("203.0.113.7")), ip("198.51.100.4"));
        assert_eq!(proxies(&[]).client_ip(ip("10.0.0.2"), Some("203.0.113.7")), ip("10.0.0.2"));
    }

    #[test]
    fn the_client_is_the_first_address_our_proxies_do_not_vouch_for() {
        let trusted = proxies(&["10.0.0.0/8", "192.0.2.0/24"]);
        let proxy = ip("10.0.0.2");
        assert_eq!(trusted.client_ip(proxy, Some("203.0.113.7")), ip("203.0.113.7"));
        // Entries left of the client were written by the client.
        assert_eq!(trusted.client_ip(proxy, Some("1.1.1.1, 203.0.113.7")), ip("203.0.113.7"));
        // Two of our proxies in a row (a CDN in front of the edge).
        assert_eq!(trusted.client_ip(proxy, Some("1.1.1.1, 203.0.113.7, 192.0.2.10")), ip("203.0.113.7"));
        // A client inside our network.
        assert_eq!(trusted.client_ip(proxy, Some("10.0.0.99")), ip("10.0.0.99"));
        // No or unreadable header: the proxy itself is all we know.
        assert_eq!(trusted.client_ip(proxy, None), proxy);
        assert_eq!(trusted.client_ip(proxy, Some("unknown")), proxy);
        assert_eq!(trusted.client_ip(proxy, Some("203.0.113.7:51234")), ip("203.0.113.7"));
        assert_eq!(trusted.client_ip(ip("::ffff:10.0.0.2"), Some("2001:db8::5")), ip("2001:db8::5"));
    }
}
