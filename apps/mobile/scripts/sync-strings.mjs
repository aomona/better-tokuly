#!/usr/bin/env bun
import fs from "node:fs";
import path from "node:path";

const APP_DIR = path.resolve(import.meta.dir, "..");
const REPO_ROOT = path.resolve(APP_DIR, "../..");
const STRINGS_DIR = path.join(APP_DIR, "strings");

const INTERPOLATION_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;

const EXACT_MOBILE_EXTRAS = {
  ja: {
    "purpose.location": "現在地を共有し、友達との地図表示に使います。",
    "purpose.locationBackground": "アプリを閉じている間も位置情報の共有を続けます。",
    "purpose.camera": "写真や動画を撮影し、QRコードを読み取るために使います。",
    "purpose.microphone": "音声や動画の録音、通話の音声に使います。",
    "purpose.photos": "端末の写真を投稿・保存するために使います。",
    "purpose.notifications": "メッセージや着信、友達からの通知をお知らせします。",
    "purpose.motion": "歩数や移動状態に応じた位置精度の調整に使います。",
    "channel.location.name": "位置情報の共有",
    "channel.location.description": "バックグラウンド位置情報共有のステータス通知",
    "channel.messages.name": "メッセージ",
    "channel.messages.description": "チャットやダイレクトメッセージの通知",
    "channel.calls.name": "通話",
    "channel.calls.description": "音声通話・ビデオ通話の着信通知",
    "channel.social.name": "友達・アクティビティ",
    "channel.social.description": "友達リクエスト、リアクション、お知らせ",
    "exact.appName": "Tokuly",
    "exact.tagline": "友達と位置情報共有を楽しもう!",
    "exact.tab.map": "マップ",
    "exact.tab.feed": "フィード",
    "exact.tab.chat": "チャット",
    "exact.tab.friends": "友達",
    "exact.tab.notifications": "通知",
    "exact.tab.me": "マイページ",
    "exact.session.loadingTitle": "セッションを確認中…",
    "exact.session.serverTitle": "サーバーを選択",
    "exact.session.serverSubtitle": "接続する Tokuly サーバーの URL を入力してください。",
    "exact.session.serverUrlLabel": "サーバー URL",
    "exact.session.serverUrlPlaceholder": "https://example.tokuly.app",
    "exact.session.serverConnect": "このサーバーに接続",
    "exact.session.serverConnecting": "接続を確認中…",
    "exact.session.serverPresetLocal": "ローカル開発サーバー",
    "exact.session.welcomeHero": "友達と位置情報共有を楽しもう!",
    "exact.session.welcomeServer": "接続先サーバー: {server}",
    "exact.session.changeServer": "サーバーを変更",
    "exact.session.signIn": "ログイン",
    "exact.session.signUp": "アカウントを作成",
    "exact.session.signInTitle": "ログイン",
    "exact.session.signUpTitle": "アカウント作成",
    "exact.session.identifierLabel": "ユーザー名またはメールアドレス",
    "exact.session.identifierPlaceholder": "alice",
    "exact.session.passwordLabel": "パスワード",
    "exact.session.passwordPlaceholder": "8文字以上",
    "exact.session.handleLabel": "ハンドル (@なし)",
    "exact.session.handlePlaceholder": "taro",
    "exact.session.displayNameLabel": "表示名",
    "exact.session.displayNamePlaceholder": "たろう",
    "exact.session.birthYearLabel": "生年 (西暦)",
    "exact.session.birthMonthLabel": "月",
    "exact.session.birthDayLabel": "日",
    "exact.session.backToWelcome": "戻る",
    "exact.session.submitting": "送信中…",
    "exact.session.accountsTitle": "アカウント",
    "exact.session.accountsActive": "使用中",
    "exact.session.accountsSwitch": "切り替え",
    "exact.session.accountsAdd": "アカウントを追加",
    "exact.session.accountsSwitchServer": "サーバーを切り替え",
    "exact.session.accountsSignOut": "ログアウト",
    "exact.session.accountsRemove": "削除",
    "exact.session.accountsEmpty": "保存されているアカウントはありません。",
    "exact.session.tooYoungTitle": "ご利用いただけません",
    "exact.session.tooYoungBody":
      "13歳未満の方は Tokuly をご利用いただけません。別のアカウントに切り替えるかログアウトしてください。",
    "exact.session.birthdateTitle": "生年月日の登録",
    "exact.session.birthdateBody": "安全にご利用いただくため、生年月日を入力してください。",
    "exact.session.birthdateSubmit": "保存して続ける",
    "exact.me.activeServer": "サーバー: {server}",
    "exact.me.minorBadge": "未成年保護モード",
    "exact.me.hubTitle": "すべての機能",
    "exact.area.skeletonTitle": "準備中",
    "exact.area.skeletonNote": "Phase 2 でネイティブ Exact 画面へ本実装予定です。",
    "exact.area.back": "戻る",
    "exact.area.mapLayers": "マップレイヤー",
    "exact.area.miniapps": "ミニアプリ",
    "exact.area.stories": "ストーリー",
    "exact.area.shorts": "ショート",
    "exact.area.video": "ビデオ",
    "exact.area.live": "ライブ",
    "exact.area.chatNew": "新しいチャット",
    "exact.area.calls": "通話",
    "exact.area.friendsAdd": "友達を追加",
    "exact.area.friendsRequests": "友達リクエスト",
    "exact.area.licenses": "オープンソースライセンス",
    "exact.area.media": "メディア",
    "exact.area.web": "Web引き継ぎ",
  },
  en: {
    "purpose.location": "Share your current location and show where you are on the map.",
    "purpose.locationBackground": "Keep sharing your location with friends in the background.",
    "purpose.camera": "Take photos and videos and scan QR codes.",
    "purpose.microphone": "Record audio and video and join voice or video calls.",
    "purpose.photos": "Choose and save photos from your library.",
    "purpose.notifications": "Receive messages, incoming calls, and friend updates.",
    "purpose.motion": "Adjust location accuracy based on your movement.",
    "channel.location.name": "Location Sharing",
    "channel.location.description": "Background location sharing status notifications",
    "channel.messages.name": "Messages",
    "channel.messages.description": "Chat and direct message notifications",
    "channel.calls.name": "Calls",
    "channel.calls.description": "Incoming voice and video call alerts",
    "channel.social.name": "Friends & Activity",
    "channel.social.description": "Friend requests, reactions, and activity updates",
    "exact.appName": "Tokuly",
    "exact.tagline": "Share your now with friends!",
    "exact.tab.map": "Map",
    "exact.tab.feed": "Feed",
    "exact.tab.chat": "Chat",
    "exact.tab.friends": "Friends",
    "exact.tab.notifications": "Alerts",
    "exact.tab.me": "Me",
    "exact.session.loadingTitle": "Checking session…",
    "exact.session.serverTitle": "Choose Server",
    "exact.session.serverSubtitle": "Enter the URL of the Tokuly server you want to connect to.",
    "exact.session.serverUrlLabel": "Server URL",
    "exact.session.serverUrlPlaceholder": "https://example.tokuly.app",
    "exact.session.serverConnect": "Connect to Server",
    "exact.session.serverConnecting": "Connecting…",
    "exact.session.serverPresetLocal": "Local Development Server",
    "exact.session.welcomeHero": "Share your now with friends!",
    "exact.session.welcomeServer": "Server: {server}",
    "exact.session.changeServer": "Change Server",
    "exact.session.signIn": "Sign In",
    "exact.session.signUp": "Create Account",
    "exact.session.signInTitle": "Sign In",
    "exact.session.signUpTitle": "Create Account",
    "exact.session.identifierLabel": "Handle or Email",
    "exact.session.identifierPlaceholder": "alice",
    "exact.session.passwordLabel": "Password",
    "exact.session.passwordPlaceholder": "8+ characters",
    "exact.session.handleLabel": "Handle (without @)",
    "exact.session.handlePlaceholder": "alice",
    "exact.session.displayNameLabel": "Display Name",
    "exact.session.displayNamePlaceholder": "Alice",
    "exact.session.birthYearLabel": "Birth Year",
    "exact.session.birthMonthLabel": "Month",
    "exact.session.birthDayLabel": "Day",
    "exact.session.backToWelcome": "Back",
    "exact.session.submitting": "Submitting…",
    "exact.session.accountsTitle": "Accounts",
    "exact.session.accountsActive": "Active",
    "exact.session.accountsSwitch": "Switch",
    "exact.session.accountsAdd": "Add Account",
    "exact.session.accountsSwitchServer": "Switch Server",
    "exact.session.accountsSignOut": "Sign Out",
    "exact.session.accountsRemove": "Remove",
    "exact.session.accountsEmpty": "No saved accounts.",
    "exact.session.tooYoungTitle": "Age Requirement",
    "exact.session.tooYoungBody":
      "Tokuly requires users to be at least 13 years old. Please switch accounts or sign out.",
    "exact.session.birthdateTitle": "Confirm Birthdate",
    "exact.session.birthdateBody": "Please enter your birthdate to continue using Tokuly safely.",
    "exact.session.birthdateSubmit": "Save & Continue",
    "exact.me.activeServer": "Server: {server}",
    "exact.me.minorBadge": "Minor Safety Defaults",
    "exact.me.hubTitle": "All Areas",
    "exact.area.skeletonTitle": "Coming in Phase 2",
    "exact.area.skeletonNote": "Scheduled for full native Exact implementation in Phase 2.",
    "exact.area.back": "Back",
    "exact.area.mapLayers": "Map Layers",
    "exact.area.miniapps": "Mini Apps",
    "exact.area.stories": "Stories",
    "exact.area.shorts": "Shorts",
    "exact.area.video": "Video",
    "exact.area.live": "Live",
    "exact.area.chatNew": "New Chat",
    "exact.area.calls": "Calls",
    "exact.area.friendsAdd": "Add Friend",
    "exact.area.friendsRequests": "Friend Requests",
    "exact.area.licenses": "OSS Licenses",
    "exact.area.media": "Media",
    "exact.area.web": "Web Handoff",
  },
};

function escapeMf2Literal(segment) {
  return segment.replace(/\\/g, "\\\\").replace(/\{/g, "\\{").replace(/\}/g, "\\}");
}

function convertPlaceholders(text) {
  const raw = String(text);
  let converted = "";
  let lastIndex = 0;
  for (const match of raw.matchAll(INTERPOLATION_RE)) {
    const idx = match.index ?? 0;
    converted += escapeMf2Literal(raw.slice(lastIndex, idx));
    converted += `{${match[1]}}`;
    lastIndex = idx + match[0].length;
  }
  converted += escapeMf2Literal(raw.slice(lastIndex));

  // Exact's MF2 parser treats a string starting with `.` as a declaration/matcher.
  if (/^\s*\./.test(converted)) {
    converted = converted.replace(/^\s*\.([a-zA-Z0-9]+)/, (_, ext) => ext.toUpperCase());
    if (/^\s*\./.test(converted)) {
      converted = `\u200B${converted.trimStart()}`;
    }
  }
  return converted;
}

function flatten(value, prefix, out) {
  if (typeof value === "string") {
    out[prefix] = convertPlaceholders(value);
    return;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    out[prefix] = String(value);
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      flatten(value[i], `${prefix}.${i}`, out);
    }
    return;
  }
  if (value && typeof value === "object") {
    for (const key of Object.keys(value)) {
      const next = prefix ? `${prefix}.${key}` : key;
      flatten(value[key], next, out);
    }
  }
}

async function loadLocale(locale) {
  const entry = path.join(REPO_ROOT, "packages/i18n/src", locale, "index.ts");
  const mod = await import(entry);
  const out = {};
  flatten(mod.default, "", out);
  Object.assign(out, EXACT_MOBILE_EXTRAS[locale] ?? {});
  const sorted = {};
  for (const key of Object.keys(out).sort()) {
    sorted[key] = out[key];
  }
  return sorted;
}

fs.mkdirSync(STRINGS_DIR, { recursive: true });
for (const locale of ["ja", "en"]) {
  const table = await loadLocale(locale);
  const dest = path.join(STRINGS_DIR, `${locale}.json`);
  fs.writeFileSync(dest, `${JSON.stringify(table, null, 2)}\n`, "utf8");
  console.log(
    `sync-strings: wrote ${Object.keys(table).length} keys to ${path.relative(APP_DIR, dest)}`,
  );
}
