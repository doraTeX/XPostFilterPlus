# X Post Filter Plus 0.2.3

## English

- Update Jev to `jev-1.14.0`. Saved 1.13 profiles and legacy API-key settings migrate automatically, including profiles for a provider that is not currently selected.
- Retain API keys, filtering conditions, provider selections and saved Cloudflare model choices. Keep old-model decision caches separate from 1.14 decisions.

The Cloudflare choices remain `clef`, `clef-2`, and `clef-flash`, with `clef-flash` as the default for new connections. SubQ Snap remains on 1.3. Hosts and permissions are unchanged.

## 日本語

- Jevを`jev-1.14.0`へ更新しました。保存済みの1.13設定と旧形式のAPIキー設定を自動移行します。現在選択していない接続先の設定も移行対象です。
- APIキー・判定条件・接続先・保存済みのCloudflareモデル選択を引き継ぎます。旧モデルの判定キャッシュは1.14の判定と混用しません。

Cloudflareは`clef`・`clef-2`・`clef-flash`の3タイプを引き続き選べます。新規初期値はClef-flash、SubQ Snapは1.3です。接続先ホストと権限の変更はありません。

## Validation / 検証

378 automated tests, 411 English/Japanese resource keys, TypeScript and the extension build pass. The ZIP's manifest, referenced files and SHA-256 were checked. The package matches the Claude-audited Jev 1.14 development build byte for byte except for its manifest version. Live Chrome and live provider API behavior were not tested.

378件の自動テスト、日英411キー、TypeScript、拡張ビルド、ZIPのmanifest・参照ファイル・SHA-256を確認しました。配布物は、manifestのバージョン番号を除き、Claude監査済みのJev 1.14開発ビルドとバイト単位で一致しています。実Chrome・実APIでの最終確認は未実施です。
