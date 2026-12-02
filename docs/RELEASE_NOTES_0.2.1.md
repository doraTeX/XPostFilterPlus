# X Post Filter Plus 0.2.1

## English

- Add SubQ Snap (`subq-snap-1.2`) as an AI provider. Use your own SubQ API key and grant connection permission in Chrome. All four AI hosts, including Jev, are optional.
- Reuse saved decisions and in-flight requests when the full displayed post text, provider/model and classification questions match, even across different post IDs or accounts. Expanded or changed text is classified separately.
- Label shared decisions in reports and TSV output. Attribute the communication log to the requesting post and reference it from other posts, including when the requester was initially outside the first observed position or later left the report history.
- Keep each tab's request budget independent when another tab has reached its limit. Prevent duplicate fast requests during cache lookup, invalidate pending lookups when settings change or the cache is cleared, and avoid reading the cache twice for legacy-key lookup.

Existing keyword, author and AI settings are retained. AI filtering remains an optional feature and is off by default. Adding SubQ does not automatically switch providers or grant access to it. Linked pages are not fetched.

## 日本語

- AI接続先にSubQ Snap（`subq-snap-1.2`）を追加しました。利用者自身のSubQ APIキーとChromeの接続許可が必要です。Jevを含む4つのAI接続先はすべてオプションのホスト権限です。
- 表示されたポスト本文全体・AI接続先／モデル・判定条件が同じ場合、投稿IDや投稿者が違っても保存済み結果と通信中の要求を再利用します。長文展開などで本文が変われば別に判定します。
- 判定表とTSVで共有する判定を明示します。実際に問い合わせたポストを共有元として通信ログをまとめ、ほかのポストには追加通信なしの再利用と表示します。
- あるタブが問い合わせ上限に達しても別タブまで上限扱いになる問題を修正しました。キャッシュ確認中の重複通信や、設定変更・キャッシュ消去後の古い処理を防ぎ、旧キャッシュを探す際の読み込みも削減しました。

キーワード・投稿者・AIの既存設定は維持します。AI判定はオプション機能で、初期状態では無効です。SubQへの自動切り替えや接続許可の自動付与はしません。リンク先ページは取得しません。

## Validation / 検証

350 automated tests, 411 English/Japanese resource keys, TypeScript, Vite and ZIP integrity/manifest/SHA-256 checks pass. No live Chrome or live provider API verification was performed for this release preparation. The runtime payload matches the audited development ZIP, except for the manifest version.

350件の自動テスト、日英411キー、TypeScript、Vite、ZIPの整合性・manifest・SHA-256を確認しました。今回の準備では実Chrome・実API検証はしていません。実行ファイルは監査済み開発版ZIPと同一で、manifestのバージョン番号だけが異なります。
