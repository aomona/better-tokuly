/** Federation: the account on other servers of the fediverse (Misskey, Mastodon…). */
export default {
  settingsRow: {
    title: "Other servers",
    hint: "Federation with Misskey, Mastodon and more",
  },
  title: "Other servers",
  group: "Federation",
  lead: "Turn it on and people on Misskey, Mastodon and other servers can follow you! Only notes you share with everyone reach them.",
  toggle: "Federate",
  onHint: "People can find you as {{address}}",
  offHint: "Nothing of yours is on other servers",
  unavailable: {
    server: "This server does not federate yet",
    minor: "Federation with other servers is for people 18 and over",
  },
  what: {
    title: "What reaches other servers",
    goes: "Your profile (name, handle, picture) and the notes you share with everyone after turning this on",
    stays:
      "Notes for friends, followers, close friends, circles or nobody, stories, chat, location and pictures (for now) never do. Neither do the notes of a locked account",
  },
  address: {
    label: "Your address",
    copy: "Copy",
    copied: "Address copied!",
    share: "Share the address",
  },
  web: {
    title: "Followers and key",
    hint: "Manage your followers on other servers and the signing key on the web",
  },
  off: {
    title: "Turn federation off?",
    body: "Other servers are told this account is gone. Your followers there are removed and the notes they got disappear.",
    confirm: "Turn off",
  },
  toast: {
    on: "Federation is on! 🌐",
    off: "Federation is off",
  },
  key: {
    title: "Signing key",
    created: "Using the key made {{when}}",
    rotate: "Renew the key",
    confirmTitle: "Renew the key?",
    confirmBody: "Your followers' servers get the new key. Use this if you think the key leaked.",
    confirm: "Renew",
    rotated: "Key renewed!",
  },
  followers: {
    title: "Followers on other servers",
    count: "{{count}}",
    empty: "None yet",
    remove: "Remove",
    block: "Block",
    more: "Show more",
    removeTitle: "Remove {{address}}?",
    removeBody:
      "They are removed from your followers and their server is told. They can follow you again.",
    blockTitle: "Block {{address}}?",
    blockBody: "They are removed from your followers and that account cannot follow you any more.",
    removed: "Follower removed",
    blocked: "Blocked",
  },
} as const;
