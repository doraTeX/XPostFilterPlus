# X Post Filter Plus 0.2.3 — Chrome Web Store申請準備

## 提出ファイル

既存の「X Post Filter Plus」を更新します。新規アイテムは作成しません。

- アップロード：`xpost-filter-plus-0.2.3.zip`（同名の`.sha256`を同梱）
- 更新内容：`RELEASE_NOTES_0.2.3.md`
- 掲載説明の確認用：`description-ja.txt` / `description-en.txt`
- プライバシー欄の確認用：`privacy-tab-ja.txt` / `privacy-tab-en.txt`
- 画像：`screenshots/`内の日英各3枚。キーワード、投稿者、AIの順です。

## 今回の管理画面での更新

1. 既存アイテムのパッケージ欄へZIPをアップロードし、表示名「X Post Filter Plus」、バージョン`0.2.3`を確認します。
2. 掲載説明は前回準備した文面から変更不要です。Jevのモデル番号は掲載していません。同梱descriptionは確認用コピーです。
3. プライバシー欄も前回準備した文面から変更不要です。前回案内したCloudflareの`clef-2`追加をまだ反映していない場合は、同梱privacy-tabのホスト権限理由を使います。単一用途・権限・データ使用区分・ポリシーURLは変更ありません。
4. ポリシーURLがGitHubの最新内容を表示することを確認します： https://github.com/doraTeX/XPostFilterPlus/blob/main/docs/PRIVACY_POLICY.md
5. 現在のストア画像が同梱の画像と同じなら再アップロードは不要です。以前の画像が残っている場合は言語別に差し替えます。配信対象を確認し、必要な項目が揃ったら「審査のため送信」へ進みます。

現在の管理画面の審査状態は未確認です。審査中の版が残っている場合、この準備を理由に取り消す操作は行っていません。

## 検証

378件のテスト、日英411キー、TypeScript、拡張ビルド、ZIP整合性・manifest・参照ファイル・SHA-256を確認済みです。実行ファイルはClaude監査済みの開発ビルドと同一で、manifestのバージョンだけ更新しています。Jev 1.14の実装はClaude監査で指摘0件に収束済みです。権限追加はありません。実Chrome・実AI APIでの最終確認は未実施です。

申請用一式：`$dr1/XPostFilterPlus-0.2.3-submission/`。Chrome Web Storeへのアップロード・提出・配信と、GitHub Release作成は今回行いません。監査書類はrepo外の`AI/FilterPlus-audit/`で管理します。

公式更新手順： https://developer.chrome.com/docs/webstore/update
