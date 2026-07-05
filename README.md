# おうち在庫

祐希ちゃんのPixelでブラウザから使える、コストゼロ運用向けの在庫管理Webアプリです。

## できること

- 在庫の追加、編集、削除
- 最低ストック以下のものを「買うものリスト」に自動表示
- カテゴリ、置き場所、買う場所、メモの管理
- 端末内保存
- JSONバックアップの書き出し、読み込み
- Pixel Chromeでホーム画面追加しやすいPWA設定

## ローカルで確認する

このフォルダで起動スクリプトを使います。古いサーバーが固まっていても、自動で止めてから起動します。

```sh
chmod +x start.sh
./start.sh
```

PCでは次のURLを開きます。

```text
http://localhost:5173
```

iPhoneで確認する場合は、MacとiPhoneを同じWi-Fiにつなぎ、MacのIPアドレスを使って開きます。

```sh
ipconfig getifaddr en0
```

たとえばIPが`192.168.1.2`なら、iPhoneのSafari/Chromeで次を開きます。

```text
http://192.168.1.2:5173/
```

**重要:** iPhone では `localhost` は使えません。必ず Mac の IP アドレスを使ってください。

### iPhone で開けないとき

```sh
./iphone-check.sh
```

よくある原因:

1. **localhost を開いている** → Mac の IP（例: `http://192.168.1.2:5173/`）を使う
2. **Mac のファイアウォール** → システム設定 → ネットワーク → ファイアウォールで Python の受信を許可
3. **別ネットワーク** → Mac と iPhone が同じ Wi-Fi か確認（ゲスト Wi-Fi は不可なことが多い）
4. **iPhone 側 VPN** → VPN や iCloud プライベートリレーを OFF

LAN 越しが難しい場合は、README の GitHub Pages 公開が一番確実です（HTTPS の URL を iPhone で開けます）。

## 祐希ちゃんに渡す方法

無料で公開するならGitHub Pagesがシンプルです。

1. GitHubで空のリポジトリを作る（例: `ouchi-zaiko`）。
2. このフォルダで次を実行する。

```sh
git init
git add .
git commit -m "Add home inventory web app"
git branch -M main
git remote add origin git@github.com:YOUR_USER/ouchi-zaiko.git
git push -u origin main
```

3. GitHubの `Settings` → `Pages` を開く。
4. `Deploy from a branch` を選び、`main` / `/root` を公開する。
5. 数分後に表示される URL（例: `https://YOUR_USER.github.io/ouchi-zaiko/`）を Pixel の Chrome で開く。
6. Chrome のメニューから「ホーム画面に追加」を選ぶ。

## 大事な注意

在庫データは使っている端末のブラウザに保存されます。iPhoneで入力した内容は、祐希ちゃんのPixelには同期されません。

Pixelのブラウザデータを消すと在庫も消える可能性があるので、たまに「バックアップを書き出す」でJSONを保存しておくと安心です。
