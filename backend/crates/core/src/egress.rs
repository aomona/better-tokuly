//! The guard on requests the server makes to addresses that come from
//! outside: link previews (media), news feeds (feed), webhooks (dev) and Web
//! Push endpoints (notify). Such a request is made from inside our network,
//! so it must never reach anything that is not the public internet:
//! loopback, private ranges, link-local addresses (cloud metadata services
//! live there), carrier NAT, multicast, and every IPv6 form that embeds such
//! an IPv4 address (mapped, translated, compatible, NAT64, 6to4).
//!
//! Three checks enforce this, on every request (and every redirect hop the
//! caller follows by hand):
//! - [`check_url`] validates the URL itself (scheme, credentials, port,
//!   literal addresses); a domain with stricter URL rules checks those itself
//!   and uses [`is_public`] for literal addresses;
//! - [`GuardedResolver`] validates what a host name *resolves to*, at the
//!   moment the connection is made. Checking a name earlier and connecting
//!   later would let a hostile DNS server answer differently the second
//!   time (DNS rebinding);
//! - [`check_peer`] validates the address the response actually came from.
//!
//! [`client_builder`] puts the resolver in a client that never follows a
//! redirect on its own and never uses a proxy (a proxy would resolve the
//! name, out of the resolver's reach), with a time limit; [`read_capped`]
//! bounds what is read of an answer.
//!
//! One deliberate exception exists: a [`HostAllowance`], which an operator
//! grants to the single host of a server they run on their own network (an
//! AI model server on the LAN). Requests to that host may reach private and
//! loopback addresses on any port; link-local addresses and every cloud
//! metadata service, multicast and the other special ranges stay refused
//! even there, and every other host is judged by the policy as usual
//! ([`client_builder_allowing`], [`check_url_allowing`],
//! [`check_peer_allowing`]).
use std::{
    net::{IpAddr, Ipv4Addr, Ipv6Addr, SocketAddr},
    sync::Arc,
    time::Duration,
};

use bytes::{Bytes, BytesMut};
use ipnet::Ipv6Net;
use iprfc::{RFC1918, RFC2765, RFC3056, RFC3171, RFC4193, RFC4291, RFC6052, RFC6598, RFC6890};
use reqwest::dns::{Addrs, Name, Resolve, Resolving};
use url::{Host, Url};

/// What a guarded request may reach.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct Policy {
    /// Also permit loopback addresses and non-default ports: a server on the
    /// developer's machine or in a test. Private, link-local and every other
    /// special range stay off limits. Never set in production.
    pub allow_loopback: bool,
}

/// Why a URL (or an address it leads to) was refused.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Refusal {
    Scheme,
    Credentials,
    Port,
    NoHost,
    Address(IpAddr),
}

impl std::fmt::Display for Refusal {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Scheme => write!(f, "only http and https URLs are fetched"),
            Self::Credentials => write!(f, "URLs with credentials are not fetched"),
            Self::Port => write!(f, "only the default ports are fetched"),
            Self::NoHost => write!(f, "the URL has no host"),
            Self::Address(ip) => write!(f, "{ip} is not a public address"),
        }
    }
}

impl std::error::Error for Refusal {}

/// Whether `ip` is in a range that is never fetched: the IANA IPv4 and IPv6
/// Special-Purpose Address Registries (RFC 6890, as `iprfc` ships them),
/// IPv4 multicast (RFC 3171), and the IPv6 blocks of the addressing
/// architecture (RFC 4291: multicast, link- and site-local). Stricter than
/// the registry's "globally reachable" column on purpose: nothing we fetch
/// lives on an anycast service address.
fn is_special(ip: IpAddr) -> bool {
    RFC6890.contains(&ip) || RFC3171.contains(&ip) || RFC4291.contains(&ip)
}

fn is_public_v4(ip: Ipv4Addr) -> bool {
    !is_special(IpAddr::V4(ip))
}

fn is_public_v6(ip: Ipv6Addr) -> bool {
    // Forms that carry an IPv4 address are judged by that address.
    match embedded_v4(ip) {
        Some(v4) => is_public_v4(v4),
        None => !is_special(IpAddr::V6(ip)),
    }
}

/// IPv4-compatible IPv6 addresses (deprecated, RFC 4291 §2.5.5.1): `::/96`.
const IPV4_COMPATIBLE: Ipv6Net = Ipv6Net::new_assert(Ipv6Addr::UNSPECIFIED, 96);

/// The IPv4 address inside an IPv4-mapped (`::ffff:a.b.c.d`) or
/// IPv4-translated (`::ffff:0:a.b.c.d`, both RFC 2765), IPv4-compatible
/// (`::a.b.c.d`, the whole deprecated `::/96`), NAT64 (`64:ff9b::/96`,
/// RFC 6052) or 6to4 (`2002::/16`, RFC 3056) IPv6 address. `::` and `::1`
/// come out as `0.0.0.0` and `0.0.0.1`, which are refused like everything
/// else in `0.0.0.0/8`.
fn embedded_v4(ip: Ipv6Addr) -> Option<Ipv4Addr> {
    let octets = ip.octets();
    let v4 = |at: usize| Ipv4Addr::new(octets[at], octets[at + 1], octets[at + 2], octets[at + 3]);
    if RFC2765.contains(&ip) || IPV4_COMPATIBLE.contains(&ip) || RFC6052.contains(&ip) {
        Some(v4(12))
    } else if RFC3056.contains(&ip) {
        Some(v4(2))
    } else {
        None
    }
}

/// Whether `ip` is a globally routable unicast address.
pub fn is_public(ip: IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => is_public_v4(v4),
        IpAddr::V6(v6) => is_public_v6(v6),
    }
}

impl Policy {
    pub fn permits(self, ip: IpAddr) -> bool {
        is_public(ip) || (self.allow_loopback && ip.to_canonical().is_loopback())
    }
}

/// Validates a URL before it is requested: http(s) only, no credentials,
/// default ports only, and no literal address outside the public internet.
/// Host names are checked when they are resolved ([`GuardedResolver`]).
pub fn check_url(url: &Url, policy: Policy) -> Result<(), Refusal> {
    if !matches!(url.scheme(), "http" | "https") {
        return Err(Refusal::Scheme);
    }
    if !url.username().is_empty() || url.password().is_some() {
        return Err(Refusal::Credentials);
    }
    // `port()` is `None` for the scheme's default port.
    if url.port().is_some() && !policy.allow_loopback {
        return Err(Refusal::Port);
    }
    let address = match url.host() {
        None => return Err(Refusal::NoHost),
        Some(Host::Domain(_)) => return Ok(()),
        Some(Host::Ipv4(v4)) => IpAddr::V4(v4),
        Some(Host::Ipv6(v6)) => IpAddr::V6(v6),
    };
    if policy.permits(address) { Ok(()) } else { Err(Refusal::Address(address)) }
}

/// Whether `ip` is on a private network an operator may run a server on:
/// the private IPv4 ranges, carrier-grade NAT (VPN overlays such as
/// Tailscale live there), unique-local IPv6 and loopback, or public. Never
/// link-local (cloud metadata), "this network", multicast, broadcast or the
/// reserved and documentation ranges.
fn is_private_network(ip: IpAddr) -> bool {
    if ip.is_loopback() {
        return true;
    }
    let v4 = match ip {
        IpAddr::V4(v4) => Some(v4),
        IpAddr::V6(v6) => embedded_v4(v6),
    };
    if let Some(v4) = v4 {
        // Private networks (RFC 1918) and carrier-grade NAT (RFC 6598).
        return is_public_v4(v4) || v4.is_loopback() || RFC1918.contains(&v4) || RFC6598.contains(&v4);
    }
    // Unique local addresses (RFC 4193).
    let IpAddr::V6(v6) = ip else { return false };
    is_public_v6(v6) || RFC4193.contains(&v6)
}

/// Cloud metadata services that live inside the ranges [`is_private_network`]
/// opens: AWS's IPv6 endpoint (in unique-local `fc00::/7`) and Alibaba
/// Cloud's (in carrier-grade NAT `100.64.0.0/10`). The others (AWS IPv4,
/// GCP, Azure, Oracle…) are link-local or in `192.0.0.0/24`, refused anyway.
const CLOUD_METADATA: [IpAddr; 2] =
    [IpAddr::V6(Ipv6Addr::new(0xfd00, 0x0ec2, 0, 0, 0, 0, 0, 0x0254)), IpAddr::V4(Ipv4Addr::new(100, 100, 100, 200))];

fn is_cloud_metadata(ip: IpAddr) -> bool {
    let v4 = match ip {
        IpAddr::V6(v6) => embedded_v4(v6).map(IpAddr::V4),
        IpAddr::V4(_) => None,
    };
    CLOUD_METADATA.contains(&ip) || v4.is_some_and(|v4| CLOUD_METADATA.contains(&v4))
}

/// The one host an operator allowed on a private network (see the module
/// documentation). Hosts are compared as the URL parser normalises them
/// (lowercase names, bracketed IPv6).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HostAllowance {
    host: String,
}

impl HostAllowance {
    /// The allowance for the host of `url`; `None` when it has none.
    pub fn for_url(url: &Url) -> Option<Self> {
        url.host_str().map(|host| Self { host: host.to_ascii_lowercase() })
    }

    pub fn host(&self) -> &str {
        &self.host
    }

    fn covers(&self, host: &str) -> bool {
        self.host.eq_ignore_ascii_case(host.trim_start_matches('[').trim_end_matches(']'))
            || self.host.eq_ignore_ascii_case(host)
    }

    /// Whether a connection to `ip` is permitted for the allowed host.
    pub fn permits(&self, ip: IpAddr) -> bool {
        is_private_network(ip) && !is_cloud_metadata(ip)
    }
}

/// [`check_url`], except that a URL on the allowed host may use any port
/// and a literal address on a private network.
pub fn check_url_allowing(url: &Url, policy: Policy, allowance: Option<&HostAllowance>) -> Result<(), Refusal> {
    let allowance = match (allowance, url.host_str()) {
        (Some(allowance), Some(host)) if allowance.covers(host) => allowance,
        _ => return check_url(url, policy),
    };
    if !matches!(url.scheme(), "http" | "https") {
        return Err(Refusal::Scheme);
    }
    if !url.username().is_empty() || url.password().is_some() {
        return Err(Refusal::Credentials);
    }
    let address = match url.host() {
        None => return Err(Refusal::NoHost),
        Some(Host::Domain(_)) => return Ok(()),
        Some(Host::Ipv4(v4)) => IpAddr::V4(v4),
        Some(Host::Ipv6(v6)) => IpAddr::V6(v6),
    };
    if allowance.permits(address) { Ok(()) } else { Err(Refusal::Address(address)) }
}

/// Resolves `name`, keeping only the addresses `permits` accepts.
async fn resolve_permitted(
    name: Name,
    permits: impl Fn(IpAddr) -> bool,
) -> Result<Addrs, Box<dyn std::error::Error + Send + Sync>> {
    let resolved: Vec<SocketAddr> = tokio::net::lookup_host((name.as_str(), 0)).await?.collect();
    let permitted: Vec<SocketAddr> = resolved.iter().copied().filter(|address| permits(address.ip())).collect();
    match (permitted.is_empty(), resolved.first()) {
        (false, _) => Ok(Box::new(permitted.into_iter()) as Addrs),
        (true, Some(refused)) => Err(Box::new(Refusal::Address(refused.ip()))),
        (true, None) => Err(format!("{} does not resolve", name.as_str()).into()),
    }
}

/// [`GuardedResolver`] that judges the allowed host by the allowance.
#[derive(Debug, Clone)]
struct AllowingResolver {
    policy: Policy,
    allowance: Arc<HostAllowance>,
}

impl Resolve for AllowingResolver {
    fn resolve(&self, name: Name) -> Resolving {
        let (policy, allowance) = (self.policy, self.allowance.clone());
        Box::pin(async move {
            if allowance.covers(name.as_str()) {
                resolve_permitted(name, |ip| allowance.permits(ip)).await
            } else {
                resolve_permitted(name, |ip| policy.permits(ip)).await
            }
        })
    }
}

/// DNS resolver that only ever yields addresses the policy permits. A name
/// that resolves to nothing permitted fails to resolve.
#[derive(Debug, Clone, Copy)]
pub struct GuardedResolver {
    pub policy: Policy,
}

impl Resolve for GuardedResolver {
    fn resolve(&self, name: Name) -> Resolving {
        let policy = self.policy;
        Box::pin(async move { resolve_permitted(name, |ip| policy.permits(ip)).await })
    }
}

/// Whether the address a response came from is permitted: belt and braces
/// behind the resolver, for whatever path the connection took.
pub fn check_peer(response: &reqwest::Response, policy: Policy) -> Result<(), Refusal> {
    match response.remote_addr() {
        Some(peer) if !policy.permits(peer.ip()) => Err(Refusal::Address(peer.ip())),
        _ => Ok(()),
    }
}

/// [`check_peer`] for a client made by [`client_builder_allowing`]: a
/// response from the allowed host is judged by the allowance.
pub fn check_peer_allowing(
    response: &reqwest::Response,
    policy: Policy,
    allowance: Option<&HostAllowance>,
) -> Result<(), Refusal> {
    let allowed = allowance.filter(|allowance| response.url().host_str().is_some_and(|host| allowance.covers(host)));
    match (response.remote_addr(), allowed) {
        (Some(peer), Some(allowance)) if !allowance.permits(peer.ip()) => Err(Refusal::Address(peer.ip())),
        (Some(peer), None) if !policy.permits(peer.ip()) => Err(Refusal::Address(peer.ip())),
        _ => Ok(()),
    }
}

/// The guard's refusal inside a failed request, if that is why it failed
/// (the resolver's refusal travels inside the connect error).
pub fn refusal_of(error: &reqwest::Error) -> Option<Refusal> {
    let mut source: Option<&(dyn std::error::Error + 'static)> = Some(error);
    while let Some(cause) = source {
        if let Some(refusal) = cause.downcast_ref::<Refusal>() {
            return Some(refusal.clone());
        }
        source = cause.source();
    }
    None
}

/// A client builder for requests to outside addresses: only to what `guard`
/// permits (`None`: anything, for development setups that say so), never
/// following a redirect (a caller that follows them does so by hand, through
/// [`check_url`]), never through a proxy, and at most `timeout` per request
/// (connecting at most 5 seconds of it).
pub fn client_builder(guard: Option<Policy>, timeout: Duration) -> reqwest::ClientBuilder {
    let builder = reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .no_proxy()
        .connect_timeout(timeout.min(Duration::from_secs(5)))
        .timeout(timeout);
    match guard {
        Some(policy) => builder.dns_resolver(Arc::new(GuardedResolver { policy })),
        None => builder,
    }
}

/// [`client_builder`] with the guard of `policy`, except for the host of
/// `allowance`, which may resolve to addresses on a private network.
/// Literal addresses never pass a resolver: check every URL with
/// [`check_url_allowing`] and every answer with [`check_peer_allowing`].
pub fn client_builder_allowing(policy: Policy, allowance: HostAllowance, timeout: Duration) -> reqwest::ClientBuilder {
    client_builder(None, timeout).dns_resolver(Arc::new(AllowingResolver { policy, allowance: Arc::new(allowance) }))
}

/// Reads at most `max` bytes of a response body; the rest is not downloaded.
pub async fn read_capped(response: &mut reqwest::Response, max: usize) -> Result<Bytes, reqwest::Error> {
    let mut body = BytesMut::new();
    while body.len() < max {
        let Some(chunk) = response.chunk().await? else { break };
        let room = max - body.len();
        body.extend_from_slice(&chunk[..chunk.len().min(room)]);
    }
    Ok(body.freeze())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn public(ip: &str) -> bool {
        is_public(ip.parse().unwrap())
    }

    #[test]
    fn private_and_special_ipv4_ranges_are_not_public() {
        for ip in [
            "0.0.0.0",
            "0.1.2.3",
            "10.0.0.1",
            "10.255.255.255",
            "100.64.0.1",
            "100.127.255.255",
            "127.0.0.1",
            "127.255.255.254",
            "127.8.9.10",
            "169.254.169.254", // cloud metadata service
            "169.254.0.1",
            "172.16.0.1",
            "172.31.255.255",
            "192.0.0.8",
            "192.0.2.1",
            "192.88.99.1",
            "192.168.1.1",
            "198.18.0.1",
            "198.19.255.255",
            "198.51.100.7",
            "203.0.113.9",
            "224.0.0.1",
            "239.255.255.250",
            "240.0.0.1",
            "255.255.255.255",
        ] {
            assert!(!public(ip), "{ip} must be refused");
        }
        for ip in [
            "1.1.1.1",
            "8.8.8.8",
            "203.0.114.1",
            "100.63.255.255",
            "100.128.0.1",
            "172.15.255.255",
            "172.32.0.1",
            "192.167.1.1",
            "198.17.0.1",
            "198.20.0.1",
            "223.255.255.255",
        ] {
            assert!(public(ip), "{ip} is public");
        }
    }

    #[test]
    fn private_and_special_ipv6_ranges_are_not_public() {
        for ip in [
            "::",
            "::1",
            "fc00::1",
            "fd00:ec2::254", // AWS metadata over IPv6
            "fdff:ffff::1",
            "fe80::1",
            "febf::1",
            "fec0::1",
            "ff02::1",
            "2001:db8::1",
            "2001:0:4136:e378:8000:63bf:3fff:fdd2", // Teredo
            "2001::1",
            "100::1",
            "100:0:0:1::1",
            "100:0:0:1:ffff:ffff:ffff:ffff",
        ] {
            assert!(!public(ip), "{ip} must be refused");
        }
        for ip in ["2606:4700:4700::1111", "2001:4860:4860::8888", "2a00:1450:4001:81b::200e"] {
            assert!(public(ip), "{ip} is public");
        }
    }

    #[test]
    fn ipv6_forms_embedding_ipv4_are_judged_by_the_ipv4_address() {
        for ip in [
            "::ffff:127.0.0.1",
            "::ffff:10.0.0.1",
            "::ffff:169.254.169.254",
            "::127.0.0.1",
            "::10.1.2.3",
            "64:ff9b::7f00:1",    // NAT64 of 127.0.0.1
            "64:ff9b::a9fe:a9fe", // NAT64 of 169.254.169.254
            "2002:7f00:1::1",     // 6to4 of 127.0.0.1
            "2002:c0a8:101::1",   // 6to4 of 192.168.1.1
            "2002:a9fe:a9fe::",   // 6to4 of 169.254.169.254
            "64:ff9b::192.168.0.1",
            "64:ff9b::a00:1",
        ] {
            assert!(!public(ip), "{ip} must be refused");
        }
        for ip in ["::ffff:8.8.8.8", "64:ff9b::808:808", "2002:808:808::1"] {
            assert!(public(ip), "{ip} is public");
        }
    }

    #[test]
    fn translated_and_local_nat64_forms_are_not_public() {
        for ip in [
            "::ffff:0:7f00:1",    // IPv4-translated (SIIT) 127.0.0.1
            "::ffff:0:a9fe:a9fe", // IPv4-translated 169.254.169.254
            "64:ff9b:1::a00:1",   // local-use NAT64 (RFC 8215), whatever it embeds
            "64:ff9b:1:fffe::1",
            "::2", // the rest of the deprecated IPv4-compatible block
            "::0.0.1.1",
        ] {
            assert!(!public(ip), "{ip} must be refused");
        }
    }

    /// One address of each kind of range the guard refuses, by the document
    /// that reserves it: the registry's rows the hand-written list had, and
    /// those it lacked (AS112, AMT, ORCHIDv2, IPv6 benchmarking and
    /// documentation since RFC 9637, SRv6 SIDs).
    #[test]
    fn every_kind_of_special_purpose_range_is_refused() {
        for (ip, range) in [
            ("100.64.0.1", "shared address space, RFC 6598"),
            ("192.0.2.1", "documentation TEST-NET-1, RFC 5737"),
            ("198.51.100.1", "documentation TEST-NET-2, RFC 5737"),
            ("203.0.113.1", "documentation TEST-NET-3, RFC 5737"),
            ("198.18.0.1", "benchmarking, RFC 2544"),
            ("192.88.99.1", "6to4 relay anycast, RFC 3068"),
            ("192.31.196.1", "AS112, RFC 7535"),
            ("192.52.193.1", "AMT, RFC 7450"),
            ("192.175.48.1", "AS112 direct delegation, RFC 7534"),
            ("224.0.0.251", "multicast, RFC 3171"),
            ("2001:db8::1", "documentation, RFC 3849"),
            ("3fff::1", "documentation, RFC 9637"),
            ("2001:2::1", "benchmarking, RFC 5180"),
            ("2001::1", "Teredo, RFC 4380"),
            ("2001:3::1", "AMT, RFC 7450"),
            ("2001:20::1", "ORCHIDv2, RFC 7343"),
            ("2620:4f:8000::1", "AS112, RFC 7534"),
            ("5f00::1", "SRv6 SIDs, RFC 9602"),
            ("64:ff9b:1::1", "local-use NAT64, RFC 8215"),
            ("100::1", "discard-only, RFC 6666"),
            ("100:0:0:1::1", "dummy prefix, RFC 9780"),
            ("fec0::1", "site-local, RFC 4291"),
            ("ff0e::1", "multicast, RFC 4291"),
        ] {
            assert!(!public(ip), "{ip} ({range}) must be refused");
        }
        // The translation prefixes are not refused as such: what they carry decides.
        for ip in ["64:ff9b::808:808", "2002:808:808::1", "::ffff:8.8.8.8", "::ffff:0:808:808"] {
            assert!(public(ip), "{ip} carries a public address");
        }
    }

    #[test]
    fn loopback_is_only_permitted_by_the_test_policy() {
        let strict = Policy::default();
        let test = Policy { allow_loopback: true };
        for ip in ["127.0.0.1", "::1", "::ffff:127.0.0.1"] {
            let ip: IpAddr = ip.parse().unwrap();
            assert!(!strict.permits(ip) && test.permits(ip), "{ip}");
        }
        // The test policy opens loopback, nothing else.
        for ip in ["10.0.0.1", "169.254.169.254", "192.168.0.1", "fd00::1"] {
            assert!(!test.permits(ip.parse().unwrap()), "{ip}");
        }
    }

    #[test]
    fn urls_are_checked_before_any_request() {
        let check = |url: &str| check_url(&Url::parse(url).unwrap(), Policy::default());
        assert_eq!(check("https://example.com/page"), Ok(()));
        assert_eq!(check("http://example.com:80/"), Ok(()), "the default port is fine");
        assert_eq!(check("https://example.com:443/"), Ok(()), "the default port is fine");
        assert_eq!(check("https://localhost/"), Ok(()), "names are judged when they are resolved");
        assert_eq!(check("ftp://example.com/file"), Err(Refusal::Scheme));
        assert_eq!(check("file:///etc/passwd"), Err(Refusal::Scheme));
        assert_eq!(check("gopher://example.com/"), Err(Refusal::Scheme));
        assert_eq!(check("https://user:pw@example.com/"), Err(Refusal::Credentials));
        assert_eq!(check("http://example.com:8080/"), Err(Refusal::Port));
        assert_eq!(check("http://example.com:22/"), Err(Refusal::Port));
        assert_eq!(check("http://127.0.0.1/"), Err(Refusal::Address("127.0.0.1".parse().unwrap())));
        assert_eq!(
            check("http://169.254.169.254/latest/meta-data/"),
            Err(Refusal::Address("169.254.169.254".parse().unwrap()))
        );
        assert_eq!(check("http://[::1]/"), Err(Refusal::Address("::1".parse().unwrap())));
        assert_eq!(check("http://[::ffff:10.0.0.1]/"), Err(Refusal::Address("::ffff:10.0.0.1".parse().unwrap())));
        // Numeric host forms are normalised to an address by the URL parser.
        assert_eq!(check("http://2130706433/"), Err(Refusal::Address("127.0.0.1".parse().unwrap())));
        assert_eq!(check("http://0x7f.1/"), Err(Refusal::Address("127.0.0.1".parse().unwrap())));
        assert_eq!(check("http://017700000001/"), Err(Refusal::Address("127.0.0.1".parse().unwrap())));

        let test = Policy { allow_loopback: true };
        assert_eq!(check_url(&Url::parse("http://127.0.0.1:4567/x").unwrap(), test), Ok(()));
        assert_eq!(
            check_url(&Url::parse("http://10.0.0.1:4567/x").unwrap(), test),
            Err(Refusal::Address("10.0.0.1".parse().unwrap()))
        );
    }

    #[tokio::test]
    async fn resolver_refuses_names_that_point_inward() {
        let strict = GuardedResolver { policy: Policy::default() };
        let name = |host: &str| host.parse::<Name>().unwrap();
        // `localhost` resolves to loopback on every system.
        let refused = strict.resolve(name("localhost")).await.err().expect("refused");
        assert!(refused.to_string().contains("not a public address"), "{refused}");

        let test = GuardedResolver { policy: Policy { allow_loopback: true } };
        let addresses: Vec<SocketAddr> = test.resolve(name("localhost")).await.unwrap().collect();
        assert!(!addresses.is_empty() && addresses.iter().all(|a| a.ip().is_loopback()));
    }

    /// A server on loopback that answers every connection with `body`.
    async fn local_server(body: &'static str) -> u16 {
        use tokio::io::{AsyncReadExt as _, AsyncWriteExt as _};
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();
        tokio::spawn(async move {
            while let Ok((mut socket, _)) = listener.accept().await {
                let mut request = [0u8; 4096];
                let _ = socket.read(&mut request).await;
                let answer =
                    format!("HTTP/1.1 200 OK\r\ncontent-length: {}\r\nconnection: close\r\n\r\n{body}", body.len());
                let _ = socket.write_all(answer.as_bytes()).await;
            }
        });
        port
    }

    #[tokio::test]
    async fn a_guarded_client_does_not_connect_inward() {
        let port = local_server("hello").await;
        let strict = client_builder(Some(Policy::default()), Duration::from_secs(5)).build().unwrap();
        let error = strict.get(format!("http://localhost:{port}/")).send().await.unwrap_err();
        assert!(matches!(refusal_of(&error), Some(Refusal::Address(ip)) if ip.is_loopback()), "{error}");

        // Through the test policy the request goes out, and the peer is what the strict policy refuses.
        let test = client_builder(Some(Policy { allow_loopback: true }), Duration::from_secs(5)).build().unwrap();
        let mut response = test.get(format!("http://localhost:{port}/")).send().await.unwrap();
        assert_eq!(check_peer(&response, Policy { allow_loopback: true }), Ok(()));
        assert!(matches!(check_peer(&response, Policy::default()), Err(Refusal::Address(ip)) if ip.is_loopback()));
        assert_eq!(read_capped(&mut response, 3).await.unwrap().as_ref(), b"hel", "the body is cut at the cap");
    }

    #[test]
    fn an_allowance_opens_private_networks_for_its_host_only() {
        let base = Url::parse("http://lmstudio.local:1234/v1").unwrap();
        let allowance = HostAllowance::for_url(&base).unwrap();
        assert_eq!(allowance.host(), "lmstudio.local");
        for ip in [
            "192.168.1.20",
            "10.0.0.5",
            "172.16.3.4",
            "100.100.1.1",
            "127.0.0.1",
            "::1",
            "fd12:3456::1",
            "::ffff:192.168.0.2",
            "8.8.8.8",
        ] {
            assert!(allowance.permits(ip.parse().unwrap()), "{ip} may be the operator's server");
        }
        for ip in [
            "169.254.169.254",
            "fe80::1",
            "0.0.0.0",
            "224.0.0.1",
            "255.255.255.255",
            "::ffff:169.254.169.254",
            "192.0.2.1",
            "ff02::1",
            "::",
            "fd00:ec2::254",
            "100.100.100.200",
            "::ffff:100.100.100.200",
        ] {
            assert!(!allowance.permits(ip.parse().unwrap()), "{ip} stays refused, allowance or not");
        }
        let check = |url: &str| check_url_allowing(&Url::parse(url).unwrap(), Policy::default(), Some(&allowance));
        assert_eq!(check("http://lmstudio.local:1234/v1/chat/completions"), Ok(()), "any port on the allowed host");
        assert_eq!(check("http://LMStudio.local:1234/v1"), Ok(()));
        assert_eq!(check("http://other.local:1234/v1"), Err(Refusal::Port), "another host is judged by the policy");
        assert_eq!(check("ftp://lmstudio.local/"), Err(Refusal::Scheme));
        assert_eq!(check("http://u:p@lmstudio.local/"), Err(Refusal::Credentials));

        let literal = HostAllowance::for_url(&Url::parse("http://192.168.1.20:1234/v1").unwrap()).unwrap();
        let check = |url: &str| check_url_allowing(&Url::parse(url).unwrap(), Policy::default(), Some(&literal));
        assert_eq!(check("http://192.168.1.20:1234/v1/models"), Ok(()));
        assert_eq!(check("http://192.168.1.21:1234/v1"), Err(Refusal::Port), "only that one address");
        assert_eq!(check("http://192.168.1.21/v1"), Err(Refusal::Address("192.168.1.21".parse().unwrap())));
        let metadata = HostAllowance::for_url(&Url::parse("http://169.254.169.254/").unwrap()).unwrap();
        assert_eq!(
            check_url_allowing(
                &Url::parse("http://169.254.169.254/latest").unwrap(),
                Policy::default(),
                Some(&metadata)
            ),
            Err(Refusal::Address("169.254.169.254".parse().unwrap())),
            "no allowance opens link-local addresses"
        );
        let v6 = HostAllowance::for_url(&Url::parse("http://[fd00::5]:1234/v1").unwrap()).unwrap();
        assert_eq!(
            check_url_allowing(&Url::parse("http://[fd00::5]:1234/v1").unwrap(), Policy::default(), Some(&v6)),
            Ok(())
        );
    }

    #[tokio::test]
    async fn an_allowing_client_reaches_the_allowed_host_and_nothing_else() {
        let port = local_server("hello").await;
        let allowance = HostAllowance::for_url(&Url::parse("http://localhost/").unwrap()).unwrap();
        let client =
            client_builder_allowing(Policy::default(), allowance.clone(), Duration::from_secs(5)).build().unwrap();
        let response = client.get(format!("http://localhost:{port}/")).send().await.unwrap();
        assert_eq!(check_peer_allowing(&response, Policy::default(), Some(&allowance)), Ok(()));
        assert!(check_peer_allowing(&response, Policy::default(), None).is_err());

        // Another name that points at loopback is still refused by the resolver.
        let other = HostAllowance::for_url(&Url::parse("http://lmstudio.invalid/").unwrap()).unwrap();
        let client = client_builder_allowing(Policy::default(), other, Duration::from_secs(5)).build().unwrap();
        let error = client.get(format!("http://localhost:{port}/")).send().await.unwrap_err();
        assert!(matches!(refusal_of(&error), Some(Refusal::Address(ip)) if ip.is_loopback()), "{error}");
    }

    #[tokio::test]
    async fn a_guarded_client_follows_no_redirect_and_gives_up_in_time() {
        use tokio::io::{AsyncReadExt as _, AsyncWriteExt as _};
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let port = listener.local_addr().unwrap().port();
        tokio::spawn(async move {
            let (mut socket, _) = listener.accept().await.unwrap();
            let _ = socket.read(&mut [0u8; 4096]).await;
            let _ = socket
                .write_all(b"HTTP/1.1 302 Found\r\nlocation: http://169.254.169.254/\r\ncontent-length: 0\r\n\r\n")
                .await;
            // The second connection is accepted and never answered.
            let (_silent, _) = listener.accept().await.unwrap();
            tokio::time::sleep(Duration::from_secs(30)).await;
        });
        let client = client_builder(Some(Policy { allow_loopback: true }), Duration::from_millis(500)).build().unwrap();
        let response = client.get(format!("http://127.0.0.1:{port}/")).send().await.unwrap();
        assert_eq!(response.status(), reqwest::StatusCode::FOUND, "the redirect is the caller's to follow");
        let error = client.get(format!("http://127.0.0.1:{port}/")).send().await.unwrap_err();
        assert!(error.is_timeout(), "{error}");
    }
}
