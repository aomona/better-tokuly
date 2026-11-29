//! Transactional emails sent by the identity domain.
use std::{future::Future, time::Duration};

use askama::Template;
use tokuly_core::prelude::*;

use crate::Identity;

/// How long [`Identity::mail_once`] holds a mail being sent: longer than a
/// send takes, much shorter than an event consumer retries.
const SENDING: Duration = Duration::from_secs(5 * 60);
/// How long a sent mail is remembered: longer than an event is retried or
/// redriven for (`tokuly_core::dead_letters` keeps them 30 days).
const SENT: Duration = Duration::from_secs(31 * 24 * 3600);

struct Mail {
    subject: String,
    heading: String,
    body: String,
    button: String,
    url: String,
    footer: String,
}

fn japanese(locale: &str) -> bool {
    locale.to_ascii_lowercase().starts_with("ja")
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
        let mail = if japanese(locale) {
            Mail {
                subject: "【Tokuly】メールアドレスの確認".into(),
                heading: if changing {
                    "新しいメールアドレスを確認しよう！".into()
                } else {
                    "Tokulyへようこそ！".into()
                },
                body: "下のボタンを押して、メールアドレスの確認を完了してください。このリンクは24時間有効です。".into(),
                button: "メールアドレスを確認".into(),
                url,
                footer: "このメールに心当たりがない場合は、何もせずに破棄してください。".into(),
            }
        } else {
            Mail {
                subject: "Confirm your email for Tokuly".into(),
                heading: if changing { "Confirm your new email address".into() } else { "Welcome to Tokuly!".into() },
                body: "Tap the button below to confirm your email address. The link is valid for 24 hours.".into(),
                button: "Confirm email".into(),
                url,
                footer: "If you did not request this, you can safely ignore this email.".into(),
            }
        };
        self.deliver(to, mail).await
    }

    pub(crate) async fn send_password_reset_mail(&self, to: &str, locale: &str, token: &str) -> AppResult<()> {
        let url = self.core.web_url(&format!("reset-password?token={token}"));
        let mail = if japanese(locale) {
            Mail {
                subject: "【Tokuly】パスワードの再設定".into(),
                heading: "パスワードを再設定しよう".into(),
                body: "下のボタンから新しいパスワードを設定できます。このリンクは1時間有効で、一度だけ使えます。"
                    .into(),
                button: "パスワードを再設定".into(),
                url,
                footer: "再設定を依頼していない場合は、このメールを無視してください。パスワードは変更されません。"
                    .into(),
            }
        } else {
            Mail {
                subject: "Reset your Tokuly password".into(),
                heading: "Reset your password".into(),
                body: "Use the button below to choose a new password. The link is valid for 1 hour and works once."
                    .into(),
                button: "Reset password".into(),
                url,
                footer: "If you did not ask for this, ignore this email and your password stays the same.".into(),
            }
        };
        self.deliver(to, mail).await
    }

    pub(crate) async fn send_data_export_mail(&self, to: &str, locale: &str, download_url: &str) -> AppResult<()> {
        let mail = if japanese(locale) {
            Mail {
                subject: "【Tokuly】データのエクスポートが完了しました".into(),
                heading: "データの準備ができました".into(),
                body: "リクエストされたTokulyのデータをダウンロードできます。このリンクは7日間有効です。".into(),
                button: "データをダウンロード".into(),
                url: download_url.to_owned(),
                footer: "このリンクは他の人と共有しないでください。".into(),
            }
        } else {
            Mail {
                subject: "Your Tokuly data export is ready".into(),
                heading: "Your data is ready".into(),
                body: "The export of your Tokuly data can be downloaded now. The link is valid for 7 days.".into(),
                button: "Download data".into(),
                url: download_url.to_owned(),
                footer: "Do not share this link with anyone.".into(),
            }
        };
        self.deliver(to, mail).await
    }

    /// The recovery codes of the account stopped working
    /// ([`Identity::forget_recovery_codes`]); the button leads to the
    /// two-step settings, where turning it off and on gives new ones.
    pub(crate) async fn send_recovery_codes_revoked_mail(&self, to: &str, locale: &str) -> AppResult<()> {
        self.deliver(to, recovery_codes_revoked_mail(japanese(locale), self.core.web_url("settings/security"))).await
    }
}

fn recovery_codes_revoked_mail(japanese: bool, url: String) -> Mail {
    if japanese {
        Mail {
            subject: "【Tokuly】2段階認証のリカバリーコードが使えなくなりました".into(),
            heading: "リカバリーコードが使えなくなったよ".into(),
            body: "みんなのアカウントを守るために、Tokulyが発行した2段階認証のリカバリーコードをぜんぶ無効にしました。あなたが何かしたわけじゃないので安心してね！認証アプリのコードではこれまでどおりログインできます。2段階認証をいったんオフにしてオンにし直すと、新しいリカバリーコードがもらえるよ。".into(),
            button: "2段階認証を設定し直す".into(),
            url,
            footer: "前のリカバリーコードはもう使えないので、メモや保存したファイルは捨ててOKです。".into(),
        }
    } else {
        Mail {
            subject: "Your Tokuly recovery codes no longer work".into(),
            heading: "Your recovery codes were invalidated".into(),
            body: "To keep accounts safe, Tokuly invalidated every two-step verification recovery code it had issued. You did nothing wrong! Codes from your authenticator app still sign you in. Turn two-step verification off and on again to get new recovery codes.".into(),
            button: "Set up two-step verification again".into(),
            url,
            footer: "The old recovery codes no longer work, so you can throw away any copy you kept.".into(),
        }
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
    /// `(subject, heading, body)` in Japanese or English.
    fn text(self, japanese: bool) -> (&'static str, &'static str, &'static str) {
        match (self, japanese) {
            (Self::PasswordChanged, true) => (
                "【Tokuly】パスワードが変更されました",
                "パスワードが変わったよ",
                "あなたのTokulyアカウントのパスワードが変更されました。ほかの端末はログアウトしています。",
            ),
            (Self::PasswordChanged, false) => (
                "Your Tokuly password was changed",
                "Your password was changed",
                "The password of your Tokuly account was just changed. Your other devices were signed out.",
            ),
            (Self::PasskeyAdded, true) => (
                "【Tokuly】パスキーが追加されました",
                "新しいパスキーが追加されたよ",
                "あなたのTokulyアカウントに、新しいパスキーが追加されました。このパスキーでログインできます。",
            ),
            (Self::PasskeyAdded, false) => (
                "A passkey was added to your Tokuly account",
                "A new passkey was added",
                "A new passkey was added to your Tokuly account. It can now be used to sign in.",
            ),
            (Self::TotpEnabled, true) => (
                "【Tokuly】2段階認証がオンになりました",
                "2段階認証がオンになったよ",
                "あなたのTokulyアカウントで、認証アプリによる2段階認証がオンになりました。",
            ),
            (Self::TotpEnabled, false) => (
                "Two-step verification is on for your Tokuly account",
                "Two-step verification is on",
                "Two-step verification with an authenticator app was turned on for your Tokuly account.",
            ),
            (Self::TotpDisabled, true) => (
                "【Tokuly】2段階認証がオフになりました",
                "2段階認証がオフになったよ",
                "あなたのTokulyアカウントで、2段階認証がオフになりました。",
            ),
            (Self::TotpDisabled, false) => (
                "Two-step verification is off for your Tokuly account",
                "Two-step verification is off",
                "Two-step verification was turned off for your Tokuly account.",
            ),
        }
    }
}

impl Identity {
    /// Tells the address on file about a security change. The button leads to
    /// the password reset, for when it was not the owner.
    pub(crate) async fn send_security_notice(&self, to: &str, locale: &str, notice: SecurityNotice) -> AppResult<()> {
        let ja = japanese(locale);
        let (subject, heading, body) = notice.text(ja);
        let url = self.core.web_url("reset-password");
        let mail = if ja {
            Mail {
                subject: subject.into(),
                heading: heading.into(),
                body: body.into(),
                button: "心当たりがない場合はこちら".into(),
                url,
                footer: "あなたが行った変更なら、このメールは無視してOKです。心当たりがない場合は、すぐにパスワードを再設定してください。".into(),
            }
        } else {
            Mail {
                subject: subject.into(),
                heading: heading.into(),
                body: body.into(),
                button: "This wasn't me".into(),
                url,
                footer: "If you made this change, you can ignore this email. If not, reset your password right away."
                    .into(),
            }
        };
        self.deliver(to, mail).await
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
        let mail = if japanese(locale) {
            Mail {
                subject: "【Tokuly】メールアドレスが変更されました".into(),
                heading: "メールアドレスが変わったよ".into(),
                body: format!(
                    "あなたのTokulyアカウントのメールアドレスが {new_email} に変更されました。心当たりがない場合は、下のボタンで元のアドレスに戻せます（7日間有効）。すべての端末からログアウトされるので、そのあとパスワードも再設定してください。"
                ),
                button: "元のアドレスに戻す".into(),
                url,
                footer: "あなたが行った変更なら、このメールは無視してOKです。".into(),
            }
        } else {
            Mail {
                subject: "The email of your Tokuly account was changed".into(),
                heading: "Your email address was changed".into(),
                body: format!(
                    "The email address of your Tokuly account was changed to {new_email}. If this wasn't you, the button below moves it back to this address (valid for 7 days) and signs out every device; then reset your password."
                ),
                button: "Move it back".into(),
                url,
                footer: "If you made this change, you can ignore this email.".into(),
            }
        };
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
            let (ja, en) = (notice.text(true), notice.text(false));
            assert!(ja.0.starts_with("【Tokuly】") && !ja.2.is_empty(), "{notice:?}");
            assert!(en.0.is_ascii() && en.0.contains("Tokuly") && !en.2.is_empty(), "{notice:?}");
        }
    }

    #[test]
    fn the_recovery_codes_mail_has_both_languages_and_leads_to_the_two_step_settings() {
        let url = "https://tokuly.test/settings/security".to_owned();
        let (ja, en) =
            (recovery_codes_revoked_mail(true, url.clone()), recovery_codes_revoked_mail(false, url.clone()));
        assert!(ja.subject.starts_with("【Tokuly】") && ja.body.contains("リカバリーコード"));
        assert!(en.subject.is_ascii() && en.body.contains("recovery codes"));
        assert!(ja.url == url && en.url == url);
    }

    #[test]
    fn html_escapes_dynamic_values() {
        let mail = Mail {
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
        for (name, japanese) in [("ja", true), ("en", false)] {
            let (text, html) = render(&recovery_codes_revoked_mail(japanese, url.clone())).unwrap();
            insta::assert_snapshot!(format!("recovery_codes_revoked_{name}_text"), text);
            insta::assert_snapshot!(format!("recovery_codes_revoked_{name}_html"), html);
        }
    }
}
