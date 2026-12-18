# XPostFilterPlus 0.2.5：ストア文面の変更箇所

前回用意したv0.2.4の文面からの変更。ZIPは `xpost-filter-plus-0.2.5.zip`。欄ごとの見出し・説明は貼り付けず、本文だけを使用します。

## ストア説明文

### docs/STORE_LISTING.ja.md

```diff
--- 前回 v0.2.4

+++ 今回 0.2.5

@@ -10,3 +10,3 @@

 
-キーワード・投稿者の照合は端末内で行い、AIなしでも使えます。AI判定はオプション機能で、Jev・OpenAI Decisions・Cloudflare Clef・SubQ Snapに対応しています。AIを使う場合は、ご自身のAPIキーが必要です。ポスト本文と判定条件を選んだ接続先へ送信し、利用料金・取り扱いはその接続先との契約に従います。開発者によるデータ収集サーバーはありません。
+キーワード・投稿者の照合は端末内で行い、AIなしでも使えます。AI判定はオプション機能で、Jev・OpenAI Decisions・Cloudflare Clef・SubQ Snap・Gemini Decisionsに対応しています。AIを使う場合は、ご自身のAPIキーが必要です。ポスト本文と判定条件を選んだ接続先へ送信し、利用料金・取り扱いはその接続先との契約に従います。開発者によるデータ収集サーバーはありません。 Geminiの無料枠では、送信内容がGoogleのサービス改善に利用される場合があります。
 
```

### docs/STORE_LISTING.md

```diff
--- 前回 v0.2.4

+++ 今回 0.2.5

@@ -10,3 +10,3 @@

 
-Keyword and author filtering run on your device and work without AI. AI filtering is an optional feature supporting Jev, OpenAI Decisions, Cloudflare Clef, and SubQ Snap. It requires your own provider API key and sends post text and your conditions to that provider; its fees and terms apply. The extension has no developer-operated data collection server.
+Keyword and author filtering run on your device and work without AI. AI filtering is an optional feature supporting Jev, OpenAI Decisions, Cloudflare Clef, SubQ Snap, and Gemini Decisions. It requires your own provider API key and sends post text and your conditions to that provider; its fees and terms apply. The extension has no developer-operated data collection server. With Gemini’s free tier, submitted content may be used to improve Google services.
 
```

## プライバシー欄

変更する欄は「単一用途の説明」と「ホスト権限が必要な理由」の2か所です。Google無料枠での取り扱いは公開ポリシーとストア説明文にも追記済みです。

### 単一用途の説明（en、206文字）

```text
Hide X posts based on keywords or author-filter rules entered by the user, or semantic conditions evaluated by an AI filtering option: Jev, OpenAI Decisions, Cloudflare Clef, SubQ Snap, or Gemini Decisions.
```

### ホスト権限が必要な理由（en、922文字）

```text
https://x.com/* and https://twitter.com/*: Read post text and author account IDs/display names to filter posts and show filtering controls. Linked pages are not fetched.

The following AI hosts are optional and accessed only after the user chooses a provider and grants connection permission. They receive post text and classification conditions and return decisions; author metadata is not added.
https://api.typesafe.ai/*: Jev, authenticated with the user's Jev API key.
https://api.openai.com/*: OpenAI Decisions, authenticated with the user's OpenAI API key.
https://api.cloudflare.com/*: Cloudflare Clef (clef, clef-2, or clef-flash), using the user's Cloudflare API token and account ID.

https://api.subq.ai/*: SubQ Snap, authenticated with the user's SubQ API key.

https://generativelanguage.googleapis.com/*: Gemini Decisions, using the user's Gemini API key.

AI provider access is not required at installation.
```

### 単一用途の説明（ja、123文字）

```text
Xのポストを、利用者が入力したキーワード・投稿者の条件、またはオプション機能のAI（Jev、OpenAI Decisions、Cloudflare Clef、SubQ Snap、Gemini Decisions）による意味判定で非表示にすること。
```

### ホスト権限が必要な理由（ja、565文字）

```text
https://x.com/* および https://twitter.com/*：ポスト本文と投稿者のアカウントID・表示名を読み取り、非表示処理と設定操作を提供します。リンク先は取得しません。

以下はオプション機能のAI接続先です。利用者が接続先を選択し、通信を許可した後に、ポスト本文・判定条件を送信して結果を受け取ります。投稿者情報を要求に追加しません。
https://api.typesafe.ai/*：Jev。利用者のJev APIキーで認証します。
https://api.openai.com/*：OpenAI Decisions。利用者のOpenAI APIキーで認証します。
https://api.cloudflare.com/*：Cloudflare Clef（clef・clef-2・clef-flash）。利用者のAPIトークンとアカウントIDを使用します。

https://api.subq.ai/*：SubQ Snap。利用者のSubQ APIキーで認証します。
https://generativelanguage.googleapis.com/*：Gemini Decisions。利用者のGemini APIキーで認証します。

インストール時にAI接続先への通信許可は必要ありません。
```

## 変更不要の欄

- storage・alarmsの理由。
- データ使用のチェックボックスと3つの宣誓。
- プライバシーポリシーのURL。URLはそのままで、mainへのpush後はGoogleを追加した更新済み本文を表示します。

拡張の短い説明はZIP内のmanifest/言語リソースに反映済みです。ストアの長い説明文は上の差分に従って変更してください。
