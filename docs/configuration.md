# 設定

設定は 3 か所にあり、上にあるものほど優先されます。どれも決めていなければ既定値です。

| 置き場所 | 中身 |
|---|---|
| 環境変数（`.env`） | 秘密鍵と、どこから届くか（`TOKULY_SECRET`、パスワード、`TOKULY_PUBLIC_URL` など）。`TOKULY_*` は何よりも優先されるので、コンテナや CI での上書きにも使える |
| `config/tokuly.toml` | それ以外の設定。全項目・既定値・説明は [`tokuly.example.toml`](tokuly.example.toml)（`tokuly config example` が生成） |
| 管理画面「サーバー設定」 | 上限・保存期間・調整用の設定など、各ドメインが許したものだけ（変更履歴と監査ログ付き）。接続先・秘密鍵・安全装置・お金に関わる設定は上の 2 つでだけ決める |

- `tokuly.toml` は `[media] max_video_hours = 3` のようにドメインごとのセクションに分かれます。
  知らないキーや型の違う値があると、キー名を表示して起動を止めます。
- 環境変数か `tokuly.toml` で決めた設定は、管理画面ではロックされます。
- リクエストごとに読む設定（レート制限、メディアの上限など）はすぐ反映されます。それ以外は再起動が必要な
  プロセスが表示されます（`docker compose restart api worker`）。
- 管理画面の「設定を書き出す」で、いまの設定（秘密鍵以外）を `tokuly.toml` として保存できます。
- `TOKULY_X=` のような空の行は「設定なし」です。空に意味がある設定（`tokuly.example.toml` に
  `empty is a value` とあるもの。`TOKULY_TRUSTED_PROXIES=` など）だけは空の値として使われます。
- `docker compose run --rm api config show` で、何がどこで決まっているかを確かめられます。

設定を追加する側のルールは [`backend/settings.md`](backend/settings.md) にあります。
メトリクスとダッシュボード（`monitoring` プロファイル）の設定は [`monitoring.md`](monitoring.md) にあります。

## `TOKULY_SECRET` を入れ替える

漏れたかもしれないとき、または定期的に。誰もサインアウトさせず、配った URL も切らずに入れ替えられます。

1. `.env` で、いまの値を `TOKULY_SECRET_PREVIOUS` に移し、`TOKULY_SECRET` に新しい値（`openssl rand -hex 32`）を入れる。
2. 再起動する（`docker compose up -d`）。これから署名・封印するものは新しい鍵で、古い鍵のもの（ログイン中のセッション、
   メールのリンク、リンク画像や配信の URL、API トークン）は検証と開封だけ受け付けます。
3. `docker compose run --rm api rekey` で、保存してある秘密（ログイン中のセッション、2 段階認証の種と回復コード、サーバー設定の秘密、
   外部連携・AI・Webhook の鍵、位置情報の共有リンク、配信キーとオーバーレイ、送金先）を新しい鍵で封印し直す。
   動かしたまま実行でき、何度実行しても同じです。
4. しばらく（目安は 2 週間）待って `TOKULY_SECRET_PREVIOUS` を消し、もう一度再起動する。

**漏れたとき**は待ちません。古い鍵を受け付けているあいだ、盗んだ人は誰のアクセストークンでも作れるからです。
`docker compose stop api realtime worker` で止めてから手順 1 と 3 を行い、`TOKULY_SECRET_PREVIOUS` を消して
`docker compose up -d` で起動します。ログイン中のセッションは残りますが、作ったアクセストークンで盗んだ人がセッションや
API トークンを足したかもしれません。起動する前に `docker compose run --rm api sessions revoke-all` で、セッションと
API・OAuth のトークンをすべて取り消します（全員がログインし直し、開発者はトークンを作り直し、アプリは認可を求め直します）。
動かしたままでも実行でき、どのサーバーも古いトークンをすぐに拒みます。実行中にログインした人はそのままです（区切りはデータベースの時計で、始めてから 2 秒以内にログインした人はログインし直します）。

**データベースの写しも**漏れたかもしれないなら、手順 3 の秘密はどれも古い鍵で開き、封印し直しても中身は変わりません。
ログイン中のセッションもその一つなので、`sessions revoke-all` は欠かせません。手順 3 を `rekey --forget-recovery-codes` にすると
2 段階認証の回復コードはすべて使えなくなり、各アカウントにメール（worker が起動してから送ります）とセキュリティログで
2 段階認証をオフにしてオンにし直すよう伝えます（種も回復コードも新しくなります）。オンにし直すまでは、その人の
2 段階認証の種も盗んだ人が使えます。サーバー設定の秘密と外部連携・AI・Webhook の鍵は、発行元で取り替えてください。

古い鍵を消すと、待つあいだに一度も使われなかった API トークン・OAuth のトークンとクライアントシークレット
（使われたものは新しい鍵で書き直されます）、メールのリンク、以前の版で作られた 2 段階認証の回復コードが使えなくなります。

手順 2 の時点で一度だけ変わるもの：コミュニティの匿名の名前、位置のぼかし方、出欠のチェックインコード、Web プッシュの鍵
（ブラウザはアプリを開いたときに登録し直します。`TOKULY_VAPID_PRIVATE_KEY` を決めていれば変わりません）。
進行中だったデバイスログイン・QR での引き継ぎ・OAuth の認可（数分のもの）はやり直しになります。

## GPU を使うとき

スタンプを作るときの「背景を消す」は、写真から主役（ペット、料理、モノ、人）を切り抜くモデル
（[BiRefNet](https://github.com/ZhengPeng7/BiRefNet)）を API サーバーで動かします。NVIDIA の GPU で 1 枚 1 秒ほどです。

1. ホストに NVIDIA のドライバと [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html) を入れる
2. `.env` に `COMPOSE_FILE=compose.yaml:compose.gpu.yaml` を足して `docker compose up -d`

ONNX Runtime と CUDA のライブラリは `backend` イメージに入っています。モデルの重み（約 490 MB）は
最初の起動時にダウンロードし、ハッシュを確かめて `stamp-models` ボリュームに置きます。
GPU がなければ「背景を消す」は色で切り抜くやり方になります。GPU のないサーバーで CPU を使うこともできますが
（`TOKULY_STAMP_CUTOUT_DEVICE=cpu`）、1 枚に数十秒と数 GB のメモリがかかります。

## LAN の IP アドレスで動かすとき

`TOKULY_PUBLIC_URL=http://192.168.1.10` のように IP アドレスでひらくと、**パスキーは使えません**
（WebAuthn はドメイン名が必要）。サーバーは起動時に警告を出し、アプリはパスキーのボタンを出しません。
パスワードと 2 段階認証はそのまま使えます。`http://localhost` はドメイン名あつかいです。

## Caddy の前に CDN を置くとき

Caddy から見た接続元がすべて CDN になります。Caddy は知らない相手の `X-Forwarded-For` を捨てるので、
そのままでは**全員が CDN のアドレスとして数えられ**、アドレスごとのレート制限と接続数の上限にすぐかかります。
CDN が公開しているアドレス範囲を 2 か所に足してください。

- Caddy: [`infra/caddy/Caddyfile`](../infra/caddy/Caddyfile) の先頭にグローバル設定
  `{ servers { trusted_proxies static <範囲…> } }` を足す。
- Tokuly: `TOKULY_TRUSTED_PROXIES` と `TOKULY_RT_TRUSTED_PROXIES` に、既定値に加えて同じ範囲。

## 招待リンクをアプリで開くとき（Android）

ともだちの招待リンク（`https://<あなたのドメイン>/invite/<コード>`）は、ふだんは Web の招待ページを開き、
そこの「アプリで開く」（`tokuly://invite/<コード>`）でアプリに移ります。リンクから直接アプリを開く
（Android App Links）には、アプリを自分のドメインに向けてビルドし、その署名鍵をサーバーに教えます。

- アプリ: `EXPO_PUBLIC_TOKULY_URL=https://<あなたのドメイン>` でビルドする（`https` のときだけ、
  `/invite/` のリンクを受け取る設定が入ります）。
- サーバー: `TOKULY_ANDROID_CERT_SHA256` に、そのビルドの署名鍵の SHA-256 フィンガープリント
  （`AB:CD:…`。複数ならカンマ区切り）を入れる。パッケージ名を変えたなら `TOKULY_ANDROID_PACKAGE` も。
  Web が `/.well-known/assetlinks.json` で答えるようになり、Android がそれを確かめます。未設定なら 404 です。

iOS の Universal Links はビルドする人の Apple のチーム ID とエンタイトルメントが要るため、まだありません。
iOS では「アプリで開く」を使います。
