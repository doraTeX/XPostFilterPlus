# Set up Jev

1. Sign in to the [TypeSafe AI console](https://console.typesafe.ai/keys) and create or copy an active API key.
2. Open X Post Filter Plus settings, expand **AI exclusion classification**, and turn on **Use AI classification**.
3. Under **AI provider**, select **Jev** and enter the key.
4. Select **Allow connections to this provider** and approve Chrome's request.
5. Enter one exclusion condition per line. Settings save automatically, and the key is checked with a minimal request.
6. Return to X. New and nearby posts are classified automatically.

An invalid key or missing connection permission turns the AI section pink and displays a cause and remedy. After fixing a provider-wide failure, select **Reclassify now**. Individual post errors or refusals do not stop other posts.

The extension sends post text and classification conditions to TypeSafe AI. Fees follow your agreement with the provider. API keys remain in local extension storage.

[日本語](JEV_SETUP.ja.md) · [Privacy](PRIVACY_POLICY.md)

The model is pinned to `jev-1.16.0` (LTSafe), with a guaranteed lifespan of at least 24 months through December 16, 2028. Saved 1.13/1.14 profiles and legacy API keys migrate automatically. Old-model caches are not reused; check decisions against your existing thresholds after updating.

- [TypeSafe: models and LTSafe support](https://docs.typesafe.ai/models)
