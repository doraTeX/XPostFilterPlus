# X Post Filter Plus 0.2.2 — Chrome Web Store申請準備

## 提出ファイル

既存の「X Post Filter Plus」を更新します。新規アイテムは作成しません。

- アップロード：`xpost-filter-plus-0.2.2.zip`（同名の`.sha256`を同梱）
- 更新内容：`RELEASE_NOTES_0.2.2.md`
- 掲載説明の確認用：`description-ja.txt` / `description-en.txt`
- プライバシー欄の確認用：`privacy-tab-ja.txt` / `privacy-tab-en.txt`
- 画像：`screenshots/`内の日英各3枚。キーワード、投稿者、AIの順です。

## 今回の管理画面での更新

1. 既存アイテムのパッケージ欄へZIPをアップロードし、表示名「X Post Filter Plus」、バージョン`0.2.2`を確認します。
2. 掲載説明は従来の文面を維持できます。同梱のdescriptionは現在のrepoにある説明全文の確認用コピーです。
3. プライバシーのホスト権限理由でCloudflareのモデルを列挙している場合は、`clef, clef-2, or clef-flash`へ更新します。同梱privacy-tabの対応する欄の本文を使います。単一用途・権限・データ使用区分は前版から変わりません。
4. ポリシーURLがGitHubの最新内容を表示することを確認します： https://github.com/doraTeX/XPostFilterPlus/blob/main/docs/PRIVACY_POLICY.md
5. 現在のストア画像が同梱の画像と同じなら再アップロードは不要です。以前の画像が残っている場合は言語別に差し替えます。配信対象を確認し、必要な項目が揃ったら「審査のため送信」へ進みます。

現在の管理画面の審査状態は未確認です。審査中の版が残っている場合、この準備を理由に取り消す操作は行っていません。

## 検証

371件のテスト、日英411キー、TypeScript、拡張ビルド、ZIP整合性・manifest・参照ファイル・SHA-256を確認済みです。実行ファイルはClaude監査済みの開発ビルドと同一で、manifestのバージョンだけ更新しています。権限追加はありません。実Chrome・実AI APIでの最終確認は未実施です。

申請用一式：`$dr1/XPostFilterPlus-0.2.2-submission/`。Chrome Web Storeへのアップロード・提出・配信と、GitHub Release作成は今回行いません。監査書類はrepo外の`AI/FilterPlus-audit/`で管理します。

公式更新手順： https://developer.chrome.com/docs/webstore/update
