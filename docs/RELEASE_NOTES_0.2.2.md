# X Post Filter Plus 0.2.2

## English

- Update SubQ Snap to `subq-snap-1.3`. Saved 1.2 profiles migrate automatically while retaining API keys and classification conditions.
- Add `clef-2` to the Cloudflare model selector alongside `clef` and `clef-flash`.
- Default new Cloudflare connections to `clef-flash`. Keep existing selections, including older credentialed profiles that previously used Clef without a saved model name.

Existing keyword, author and AI settings are retained. Different models keep separate decision caches. Hosts and permissions are unchanged.

## 日本語

- SubQ Snapを`subq-snap-1.3`へ更新しました。保存済みの1.2設定は、APIキー・判定条件を保持して自動移行します。
- Cloudflareのモデル選択に`clef-2`を追加しました。`clef`・`clef-2`・`clef-flash`から選べます。
- 新規Cloudflare接続の初期値を`clef-flash`にしました。既存の選択と、モデル名未保存で従来のClefを使用していた接続設定は引き継ぎます。

キーワード・投稿者・AIの既存設定を維持し、異なるモデルの判定キャッシュは混用しません。接続先ホストと権限は変更していません。

## Validation / 検証

371 automated tests, 411 English/Japanese resource keys, TypeScript and the extension build pass. The ZIP's manifest, referenced files and SHA-256 were checked. The package matches the Claude-audited development build byte for byte except for its manifest version. Live Chrome and live provider API behavior were not tested.

371件の自動テスト、日英411キー、TypeScript、拡張ビルド、ZIPのmanifest・参照ファイル・SHA-256を確認しました。配布物は、manifestのバージョン番号を除き、Claude監査済みの開発ビルドとバイト単位で一致しています。実Chrome・実APIでの最終確認は未実施です。
