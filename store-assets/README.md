# Chrome Web Store 申請用素材

- `submission-0.2.1.md`：既存の0.2.0の審査完了後に0.2.1を申請する手順。
- `privacy-tab-ja.txt` / `privacy-tab-en.txt`：プライバシー欄の文面・チェック項目。
- 掲載説明全文：`../docs/STORE_LISTING.ja.md` / `../docs/STORE_LISTING.md`。
- 更新内容：`../docs/RELEASE_NOTES_0.2.1.md`。

申請用ZIP・文面のコピーは、repo外の `$dr1/XPostFilterPlus-0.2.1-submission/` に揃えます。審査への提出は別途ユーザーの指示を受けて行います。

## スクリーンショット

ストアの言語ごとに、次の順で3枚をアップロードします。

1. `screenshots/screenshot-1-ja.png` / `screenshot-1-en.png`：キーワードによる非表示。
2. `screenshots/screenshot-2-ja.png` / `screenshot-2-en.png`：アカウントID・表示名による非表示。表示名ごとの部分一致・完全一致を表示。
3. `screenshots/screenshot-3-ja.png` / `screenshot-3-en.png`：AIによる意味判定。Jev・OpenAI Decisions・Cloudflare Clef・SubQ Snapを表示。

すべて1280×800の24-bit RGB PNG（アルファなし）です。現行の設定UIをローカルChromeで撮影しています。入力値と使用状況は表示例のサンプルデータで、実ユーザーの情報や実API通信は使っていません。画像内のアプリ名は「X Post Filter Plus」です。英語の投稿者画面は幅512pxで通常のレスポンシブ表示を撮影し、一致方式のラベルが読めるようにしています。

再撮影する場合：

```sh
npm run preview -- --port 4179
# 別のターミナルで実行
node scripts/capture-store-screenshots.mjs
```

`preview/store.html?lang=ja&view=authors`（`view=keywords` / `ai`、`lang=en`も可）で撮影内容を確認できます。撮影は一時プロファイルのChromeを使い、普段のChromeプロファイル・設定・認証情報は使用しません。Chromeの場所は環境変数`XPF_CHROME_BINARY`、保存先は`--out-dir`で指定できます。撮影証跡は既定で一時フォルダへ保存し、repoへは入れません。
