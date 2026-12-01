//! Transactional emails sent by the identity domain.
use std::{future::Future, time::Duration};

use askama::Template;
use tokuly_core::{
    prelude::*,
    server_locale::{self, Catalog},
};

use crate::Identity;

/// How long [`Identity::mail_once`] holds a mail being sent: longer than a
/// send takes, much shorter than an event consumer retries.
const SENDING: Duration = Duration::from_secs(5 * 60);
/// How long a sent mail is remembered: longer than an event is retried or
/// redriven for (`tokuly_core::dead_letters` keeps them 30 days).
const SENT: Duration = Duration::from_secs(31 * 24 * 3600);

struct Mail {
    language: &'static str,
    direction: &'static str,
    subject: String,
    heading: String,
    body: String,
    button: String,
    url: String,
    footer: String,
}

impl Mail {
    fn new(catalog: &Catalog, key: &str, url: String) -> Self {
        let text = |field| catalog.text(&format!("mail.{key}.{field}")).to_owned();
        Self {
            language: catalog.language,
            direction: catalog.direction,
            subject: text("subject"),
            heading: text("heading"),
            body: text("body"),
            button: text("button"),
            url,
            footer: text("footer"),
        }
    }
}

/// A mail's HTML part: the layout of `templates/mail.html`, every value escaped.
#[derive(Template)]
#[template(path = "mail.html")]
struct HtmlPart<'a> {
    mail: &'a Mail,
}

/// A mail's text part, from the same values.
#[derive(Template)]
#[template(path = "mail.txt")]
struct TextPart<'a> {
    mail: &'a Mail,
}

/// The text and HTML parts of a mail.
fn render(mail: &Mail) -> askama::Result<(String, String)> {
    Ok((TextPart { mail }.render()?, HtmlPart { mail }.render()?))
}

impl Identity {
    async fn deliver(&self, to: &str, mail: Mail) -> AppResult<()> {
        let (text, html) = render(&mail)?;
        self.core.mail.send(to, &mail.subject, &text, &html).await
    }

    /// Sends a mail for `key` (an event's ID) once, however often and
    /// however many at once ask: `Ok(false)` when it was sent before. Asked
    /// while it is being sent, it fails, for the event to come back later.
    /// A send that failed is sent by the next attempt; one cut short (the
    /// process died) by an attempt after [`SENDING`]. Only a crash after the
    /// mail server took the mail and before it is noted sends it twice.
    pub(crate) async fn mail_once(&self, key: &str, send: impl Future<Output = AppResult<()>>) -> AppResult<bool> {
        let key = format!("identity:mailed:{key}");
        if !self.core.cache.set_nx(&key, "sending", SENDING).await? {
            return match self.core.cache.get_string(&key).await?.as_deref() {
                Some("sent") => Ok(false),
                _ => Err(AppError::unavailable("MAIL_SENDING", "this mail is being sent")),
            };
        }
        if let Err(e) = send.await {
            self.core.cache.del(&key).await?;
            return Err(e);
        }
        self.core.cache.set_string(&key, "sent", Some(SENT)).await?;
        Ok(true)
    }

    pub(crate) async fn send_verification_mail(
        &self,
        to: &str,
        locale: &str,
        token: &str,
        changing: bool,
    ) -> AppResult<()> {
        let url = self.core.web_url(&format!("verify-email?token={token}"));
        let catalog = server_locale::catalog(locale);
        let mut mail = Mail::new(catalog, "verification", url);
        if changing {
            mail.heading = catalog.text("mail.verification.changeHeading").to_owned();
        }
        self.deliver(to, mail).await
    }

    pub(crate) async fn send_password_reset_mail(&self, to: &str, locale: &str, token: &str) -> AppResult<()> {
        let url = self.core.web_url(&format!("reset-password?token={token}"));
        self.deliver(to, Mail::new(server_locale::catalog(locale), "passwordReset", url)).await
    }

    pub(crate) async fn send_data_export_mail(&self, to: &str, locale: &str, download_url: &str) -> AppResult<()> {
        self.deliver(to, Mail::new(server_locale::catalog(locale), "dataExport", download_url.to_owned())).await
    }

    /// The recovery codes of the account stopped working
    /// ([`Identity::forget_recovery_codes`]); the button leads to the
    /// two-step settings, where turning it off and on gives new ones.
    pub(crate) async fn send_recovery_codes_revoked_mail(&self, to: &str, locale: &str) -> AppResult<()> {
        self.deliver(
            to,
            Mail::new(server_locale::catalog(locale), "recoveryCodes", self.core.web_url("settings/security")),
        )
        .await
    }
}

/// A change to how the account signs in, told to its address so the owner
/// notices when it was not them.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum SecurityNotice {
    PasswordChanged,
    PasskeyAdded,
    TotpEnabled,
    TotpDisabled,
}

impl SecurityNotice {
    fn mail(self, catalog: &Catalog, url: String) -> Mail {
        let key = match self {
            Self::PasswordChanged => "security.passwordChanged",
            Self::PasskeyAdded => "security.passkeyAdded",
            Self::TotpEnabled => "security.totpEnabled",
            Self::TotpDisabled => "security.totpDisabled",
        };
        let mut mail = Mail::new(catalog, key, url);
        mail.button = catalog.text("mail.security.button").to_owned();
        mail.footer = catalog.text("mail.security.footer").to_owned();
        mail
    }
}

impl Identity {
    /// Tells the address on file about a security change. The button leads to
    /// the password reset, for when it was not the owner.
    pub(crate) async fn send_security_notice(&self, to: &str, locale: &str, notice: SecurityNotice) -> AppResult<()> {
        let url = self.core.web_url("reset-password");
        self.deliver(to, notice.mail(server_locale::catalog(locale), url)).await
    }

    /// Tells the previous address that the account moved to `new_email`,
    /// with a link that moves it back and signs out every device.
    pub(crate) async fn send_email_changed_mail(
        &self,
        to: &str,
        locale: &str,
        new_email: &str,
        revert_token: &str,
    ) -> AppResult<()> {
        let url = self.core.web_url(&format!("undo-email-change?token={revert_token}"));
        let catalog = server_locale::catalog(locale);
        let mut mail = Mail::new(catalog, "emailChanged", url);
        mail.body = catalog.format("mail.emailChanged.body", &[("new_email", new_email)]);
        self.deliver(to, mail).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_security_notice_has_both_languages() {
        for notice in [
            SecurityNotice::PasswordChanged,
            SecurityNotice::PasskeyAdded,
            SecurityNotice::TotpEnabled,
            SecurityNotice::TotpDisabled,
        ] {
            let (ja, en) = (
                notice.mail(server_locale::catalog("ja"), String::new()),
                notice.mail(server_locale::catalog("en"), String::new()),
            );
            assert!(ja.subject.starts_with("【Tokuly】") && !ja.body.is_empty(), "{notice:?}");
            assert!(en.subject.is_ascii() && en.subject.contains("Tokuly") && !en.body.is_empty(), "{notice:?}");
        }
    }

    #[test]
    fn the_recovery_codes_mail_has_both_languages_and_leads_to_the_two_step_settings() {
        let url = "https://tokuly.test/settings/security".to_owned();
        let (ja, en) = (
            Mail::new(server_locale::catalog("ja"), "recoveryCodes", url.clone()),
            Mail::new(server_locale::catalog("en"), "recoveryCodes", url.clone()),
        );
        assert!(ja.subject.starts_with("【Tokuly】") && ja.body.contains("リカバリーコード"));
        assert!(en.subject.is_ascii() && en.body.contains("recovery codes"));
        assert!(ja.url == url && en.url == url);
    }

    #[test]
    fn html_escapes_dynamic_values() {
        let mail = Mail {
            language: "en",
            direction: "ltr",
            subject: "s".into(),
            heading: "<b>hi</b>".into(),
            body: "a & b".into(),
            button: "go".into(),
            url: "https://x.test/?a=1&b=\"2\"".into(),
            footer: "f".into(),
        };
        let (text, html) = render(&mail).unwrap();
        assert!(html.contains("&#60;b&#62;hi&#60;/b&#62;") && html.contains("a &#38; b"));
        assert!(html.contains("https://x.test/?a=1&#38;b=&#34;2&#34;"));
        assert_eq!(text, "<b>hi</b>\n\na & b\n\nhttps://x.test/?a=1&b=\"2\"\n\nf\n");
    }

    #[test]
    fn mails_render_as_before() {
        let url = "https://tokuly.test/settings/security".to_owned();
        for name in ["ja", "en"] {
            let (text, html) = render(&Mail::new(server_locale::catalog(name), "recoveryCodes", url.clone())).unwrap();
            insta::assert_snapshot!(format!("recovery_codes_revoked_{name}_text"), text);
            insta::assert_snapshot!(format!("recovery_codes_revoked_{name}_html"), html);
        }
    }
}
