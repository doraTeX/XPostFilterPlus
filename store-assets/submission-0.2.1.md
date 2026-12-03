# X Post Filter Plus 0.2.1 — 申請準備

## 対象と現在の状態

既存の「X Post Filter Plus」を更新します。0.2.0は審査待ちのままにして、審査完了後に0.2.1を申請するための一式です。新規アイテムは作成しません。

申請用一式に含むファイル：

- `xpost-filter-plus-0.2.1.zip` と `.zip.sha256`：アップロードするパッケージとSHA-256。
- `description-ja.txt` / `description-en.txt`：掲載説明全文。既存の `docs/STORE_LISTING.ja.md` / `docs/STORE_LISTING.md` の本文です。現在の構成・文章を維持し、SubQ Snap対応を含んでいます。
- `summary-ja.txt` / `summary-en.txt`：パッケージに入る言語別の短い概要。掲載画面に別の入力欄がない場合は貼り付け不要です。
- `privacy-tab-ja.txt` / `privacy-tab-en.txt`：画面の各入力欄へ貼り付ける文面とチェック項目。
- `RELEASE_NOTES_0.2.1.md`：今回の更新内容と検証範囲。
- `screenshots/`：日本語・英語で各3枚。キーワード、投稿者、AIの順にアップロードします。
- `PRIVACY_POLICY.md` / `PRIVACY_POLICY.ja.md`：プライバシーポリシーの確認用コピー。

## 管理画面での作業

1. 0.2.0の審査結果を確認します。準備中の0.2.1を上げるために、今の審査を取り消す必要はありません。0.2.0の審査・公開が完了してから以降を行います。
2. デベロッパーダッシュボードの既存「X Post Filter Plus」を開き、「パッケージ」の「新しいパッケージをアップロード」で0.2.1のZIPを選びます。表示名が「X Post Filter Plus」、バージョンが0.2.1であることを確認します。
3. ストア掲載情報の日本語・英語の説明を対応する `description-*.txt` に差し替えます。今回のAI追加はSubQ Snapです。利用者へのメリットを説明する従来の構成を維持しています。
4. プライバシー欄は `privacy-tab-*.txt` の見出し直下の本文だけを対応する欄へ貼り付けます。必須のX/Twitterホストと、オプションのAIホストは1つの理由欄にまとめて説明します。Jevを含む4つのAIホストはすべてオプションです。
5. データ使用は「個人を特定できる情報」「認証に関する情報」「ウェブ履歴」「ウェブサイトのコンテンツ」をチェックし、3つの宣誓を確認します。投稿者フィルターと、判定表の元ページ情報の一時保存を含む申告です。
6. プライバシーポリシーURLが最新の内容であることを確認します： https://github.com/doraTeX/XPostFilterPlus/blob/main/docs/PRIVACY_POLICY.md
7. 日本語・英語それぞれのストア画像を `screenshots/screenshot-1-*.png`〜`screenshot-3-*.png` に差し替え、配信対象と各入力欄を確認し、「審査のため送信」へ進みます。確認画面で、承認後の自動公開か手動公開かを選びます。

## 検証と公開範囲

- 350件のテスト、日英411キー、TypeScript、配布ビルド、ZIPの整合性・manifest・参照ファイル・SHA-256を確認済みです。
- 監査済み開発版ZIPと比べ、manifestの0.2.0→0.2.1以外は全ファイルがバイト単位で一致しています。
- 実Chrome・実AI APIによる最終確認は未実施です。自動テストは実サービスの応答・課金の確認を含みません。
- Gitタグの作成・pushはユーザーの指示に基づいて行います。Chrome Web Storeへのアップロード・審査提出は行っていません。
- 監査書類はrepo外の `AI/FilterPlus-audit/` に保管します。

公式更新手順： https://developer.chrome.com/docs/webstore/update
