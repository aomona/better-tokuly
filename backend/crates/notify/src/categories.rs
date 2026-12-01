//! Preference categories.
//!
//! Users do not toggle individual notification kinds; they toggle a handful
//! of categories. A kind's category comes from the part before its first dot
//! (`chat.message` → `chat`), so a domain that invents a new kind needs no
//! change here. Prefixes nobody listed fall into `system`, which keeps them
//! visible rather than silently dropped.
use tokuly_core::server_locale::Catalog;

pub struct Category {
    /// Stable ID stored in the database and used by clients.
    pub id: &'static str,
    /// Kind prefixes that belong to this category.
    prefixes: &'static [&'static str],
    /// The inbox toggle cannot be turned off.
    pub inbox_locked: bool,
    /// Pushes of this category are worth waking a sleeping device for
    /// (someone is waiting, or it is about the user's safety); the others
    /// may be delivered when the device next has a good moment. This is only
    /// about delivery speed: it does not get past quiet hours or the pause,
    /// which only a request marked `urgent` does.
    pub high_priority: bool,
}

impl Category {
    pub fn label<'a>(&self, catalog: &'a Catalog) -> &'a str {
        catalog.text(&format!("notify.category.{}.label", self.id))
    }

    pub fn description<'a>(&self, catalog: &'a Catalog) -> &'a str {
        catalog.text(&format!("notify.category.{}.description", self.id))
    }
}

/// Every category, in the order settings screens show them.
pub const CATEGORIES: &[Category] = &[
    Category { id: "social", prefixes: &["social", "friend"], inbox_locked: false, high_priority: true },
    Category { id: "chat", prefixes: &["chat", "call"], inbox_locked: false, high_priority: true },
    Category { id: "geo", prefixes: &["geo", "map", "place"], inbox_locked: false, high_priority: true },
    Category {
        id: "notes",
        prefixes: &["notes", "note", "story", "stories"],
        inbox_locked: false,
        high_priority: false,
    },
    Category { id: "video", prefixes: &["video", "channel", "playlist"], inbox_locked: false, high_priority: false },
    Category { id: "live", prefixes: &["live"], inbox_locked: false, high_priority: true },
    Category { id: "spaces", prefixes: &["spaces", "space", "hangout"], inbox_locked: false, high_priority: true },
    Category { id: "moments", prefixes: &["moments", "moment"], inbox_locked: false, high_priority: true },
    Category { id: "shorts", prefixes: &["shorts", "short"], inbox_locked: false, high_priority: false },
    Category {
        id: "engagement",
        prefixes: &["engagement", "comment", "reaction"],
        inbox_locked: false,
        high_priority: false,
    },
    Category { id: "stamp", prefixes: &["stamp", "stamps", "emoji"], inbox_locked: false, high_priority: false },
    Category { id: "wallet", prefixes: &["wallet"], inbox_locked: false, high_priority: false },
    Category { id: "ask", prefixes: &["ask"], inbox_locked: false, high_priority: false },
    Category { id: "plans", prefixes: &["plans", "plan"], inbox_locked: false, high_priority: true },
    Category { id: "school", prefixes: &["school", "study"], inbox_locked: false, high_priority: false },
    Category { id: "community", prefixes: &["community"], inbox_locked: false, high_priority: false },
    Category { id: "quest", prefixes: &["quest"], inbox_locked: false, high_priority: false },
    Category { id: "feed", prefixes: &["feed", "news", "announcement"], inbox_locked: false, high_priority: false },
    Category {
        id: SYSTEM,
        prefixes: &["system", "identity", "account", "security", "admin", "media", "search", "dev"],
        inbox_locked: true,
        high_priority: true,
    },
];

const SYSTEM: &str = "system";

/// The category with this ID.
pub fn find(id: &str) -> Option<&'static Category> {
    CATEGORIES.iter().find(|c| c.id == id)
}

/// The category a notification kind belongs to.
pub fn of_kind(kind: &str) -> &'static Category {
    let prefix = kind.split('.').next().unwrap_or_default();
    CATEGORIES
        .iter()
        .find(|c| c.prefixes.contains(&prefix))
        .unwrap_or_else(|| find(SYSTEM).expect("the system category exists"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn kinds_map_to_categories_by_prefix() {
        assert_eq!(of_kind("chat.message").id, "chat");
        assert_eq!(of_kind("social.friend_request").id, "social");
        assert_eq!(of_kind("note.reply").id, "notes");
        assert_eq!(of_kind("live.started").id, "live");
        assert_eq!(of_kind("wallet.gift_received").id, "wallet");
        assert_eq!(of_kind("identity.new_sign_in").id, "system");
    }

    #[test]
    fn every_wired_domain_has_a_home_for_its_kinds() {
        assert_eq!(of_kind("quest.streak_expiring").id, "quest");
        assert_eq!(of_kind("spaces.started").id, "spaces");
        assert_eq!(of_kind("spaces.hangout_joined").id, "spaces");
        assert_eq!(of_kind("moments.prompt").id, "moments");
        assert_eq!(of_kind("community.mention").id, "community");
        assert_eq!(of_kind("shorts.published").id, "shorts");
        for kind in ["live.started", "live.reminder", "live.gift", "live.moderator"] {
            assert_eq!(of_kind(kind).id, "live", "{kind}");
        }
        // Tokens and connected applications are about the account's security.
        assert_eq!(of_kind("dev.token_created").id, "system");
        assert_eq!(of_kind("dev.app_authorized").id, "system");
    }

    #[test]
    fn unknown_prefixes_fall_back_to_system() {
        assert_eq!(of_kind("mystery.thing").id, "system");
        assert_eq!(of_kind("").id, "system");
        assert_eq!(of_kind("chatty.message").id, "system", "prefixes match whole segments");
    }

    #[test]
    fn ids_and_prefixes_are_unique() {
        let mut ids: Vec<_> = CATEGORIES.iter().map(|c| c.id).collect();
        ids.sort_unstable();
        ids.dedup();
        assert_eq!(ids.len(), CATEGORIES.len());
        let mut prefixes: Vec<_> = CATEGORIES.iter().flat_map(|c| c.prefixes.iter().copied()).collect();
        let total = prefixes.len();
        prefixes.sort_unstable();
        prefixes.dedup();
        assert_eq!(prefixes.len(), total, "a prefix belongs to exactly one category");
        for category in CATEGORIES {
            assert!(category.prefixes.contains(&category.id), "{} lists its own ID as a prefix", category.id);
        }
    }

    #[test]
    fn high_priority_categories_are_the_time_critical_ones() {
        let high: Vec<_> = CATEGORIES.iter().filter(|c| c.high_priority).map(|c| c.id).collect();
        assert_eq!(high, ["social", "chat", "geo", "live", "spaces", "moments", "plans", "system"]);
    }

    #[test]
    fn only_system_is_locked() {
        let locked: Vec<_> = CATEGORIES.iter().filter(|c| c.inbox_locked).map(|c| c.id).collect();
        assert_eq!(locked, ["system"]);
    }
}
