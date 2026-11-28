/** Federation: the account on other servers of the fediverse (Misskey, Mastodon…). */
export default {
  settingsRow: {
    title: "ほかのサーバーとつながる",
    hint: "Misskey・Mastodon などとの連合",
  },
  title: "ほかのサーバーとつながる",
  group: "連合",
  lead: "オンにすると、Misskey や Mastodon などのサーバーからあなたをフォローできるようになるよ!届くのは「みんな」に公開したノートだけだよ。",
  toggle: "連合する",
  onHint: "{{address}} で見つけてもらえるよ",
  offHint: "ほかのサーバーには何も出ていないよ",
  unavailable: {
    server: "このサーバーではまだ連合をしていないよ",
    minor: "ほかのサーバーとの連合は18歳から使えるよ",
  },
  what: {
    title: "ほかのサーバーに届くもの",
    goes: "プロフィール（なまえ・ハンドル・アイコン）と、オンにしてから「みんな」に公開したノート",
    stays:
      "ともだち・フォロワー・親友・サークル限定や非公開のノート、ストーリー、チャット、位置情報、画像（いまは）は届かないよ。鍵アカウントのノートも届かないよ",
  },
  address: {
    label: "あなたのアドレス",
    copy: "コピー",
    copied: "アドレスをコピーしたよ!",
    share: "アドレスを共有",
  },
  web: {
    title: "フォロワーと鍵",
    hint: "ほかのサーバーのフォロワーと署名の鍵は、ウェブで管理できるよ",
  },
  off: {
    title: "連合をオフにする?",
    body: "ほかのサーバーに、このアカウントがなくなったと伝えるよ。向こうのフォロワーは外れて、届いたノートも消えるよ。",
    confirm: "オフにする",
  },
  toast: {
    on: "連合をオンにしたよ!🌐",
    off: "連合をオフにしたよ",
  },
  key: {
    title: "署名の鍵",
    created: "{{when}}に作った鍵を使っているよ",
    rotate: "鍵を新しくする",
    confirmTitle: "鍵を新しくする?",
    confirmBody: "新しい鍵をフォロワーのサーバーに伝えるよ。鍵が漏れたかもと思ったときに使ってね。",
    confirm: "新しくする",
    rotated: "鍵を新しくしたよ!",
  },
  followers: {
    title: "ほかのサーバーのフォロワー",
    count: "{{count}}人",
    empty: "まだいないよ",
    remove: "外す",
    block: "ブロック",
    more: "もっと見る",
    removeTitle: "{{address}} を外す?",
    removeBody: "フォロワーから外して、相手のサーバーに伝えるよ。またフォローされることはあるよ。",
    blockTitle: "{{address}} をブロックする?",
    blockBody: "フォロワーから外して、このアカウントからはもうフォローできないようにするよ。",
    removed: "フォロワーから外したよ",
    blocked: "ブロックしたよ",
  },
} as const;
