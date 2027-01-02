# svelte-third-parties

[English](https://github.com/oekazuma/svelte-third-parties/blob/main/packages/svelte-third-parties/README.md) | **日本語**

Google アナリティクス、Meta ピクセル、YouTube、Google マップなどの外部サービスを効率よく読み込むコンポーネント集です。Svelte と SvelteKit のアプリに簡単に追加でき、表示の速さを保てます。

## AI エージェントでセットアップする

次のプロンプトを、Claude Code、Codex、Cursor などのエージェントに貼り付けてください。

```text
このプロジェクトに svelte-third-parties をセットアップしてください。

1. プロジェクトで使っているパッケージマネージャーで `svelte-third-parties` をインストールする。
2. `node_modules/svelte-third-parties/skills/svelte-third-parties/SKILL.md` を読み、その手順に従う。ファイルがなければ、代わりに https://raw.githubusercontent.com/oekazuma/svelte-third-parties/main/packages/svelte-third-parties/skills/svelte-third-parties/SKILL.md を読む。
3. Google アナリティクス、YouTube、Google マップなど、どのサービスが必要かを私に聞く。プロジェクト内で見つからない ID やキーも私に聞く。
```

手書きのスニペットの置き換えと、`@next/third-parties` や `next/script` などを使った Next.js や React のコードの移植も、エージェントが行います。

あとでイベントを追加するときなどのために、スキルをプロジェクトに残したい場合は `npx skills add oekazuma/svelte-third-parties` を実行してください。pnpm 12.11 以降では、代わりに [`pnpm approve`](https://pnpm.io/agent-skills) を使うと、パッケージに同梱のスキルがリンクされます。

## Svelte CLI でアクセス解析を追加する

[Svelte CLI](https://svelte.dev/docs/cli/sv-add) を使うと、パッケージのインストールからルートレイアウトへの追加まで済みます。使うサービスと ID は質問に答えて選びます。

```sh
npx sv add svelte-third-parties
```

選べるのは、ルートレイアウトに 1 つだけ置くサービスです。Google アナリティクス、Google タグマネージャー、Meta ピクセル、TikTok ピクセル、Plausible、Umami、Microsoft Clarity、Cloudflare Web Analytics、Fathom、Matomo、PostHog、Mixpanel に対応しています。Fathom、Matomo、PostHog、Mixpanel では、ページ移動を数えるコードも追加します。PostHog と Mixpanel では、`posthog-js` と `mixpanel-browser` もインストールします。サービスを選ばなければ、パッケージだけをインストールします。新しいプロジェクトでは `npx sv create --add svelte-third-parties` が使えます。

- 追加する行のほかは、レイアウトを書き換えません。SvelteKit を使わないプロジェクトでは `src/App.svelte` に追加します。
- もう一度実行して、別のサービスを追加できます。
- CLI のバージョン 1 以降が必要です。`npx` が古いバージョンを使うときは、`npx sv@latest add svelte-third-parties` を実行してください。
- `src/app.html` のスニペットなど、ID やコンポーネントがほかの場所にあるときは、何も変更せずにそのファイルを知らせます。そのまま追加すると、訪問が 2 回ずつ数えられるためです。先にスニペットを消すか、[AI エージェント](#ai-エージェントでセットアップする)に置き換えを任せてください。
- ID はレイアウトに直接書き込みます。環境変数から読む場合は、追加されたコードを書き換えてください。
- 訪問者の同意を求める仕組みは追加しません。同意が必要なサイトでは、[同意モード](#同意モード)か[ピクセルの同意](#ピクセルの同意)に進んでください。

答えをすべてコマンドに書くと、質問なしで終わります。スクリプトなどで使えます。

```sh
npx sv add svelte-third-parties="services:google-analytics,posthog+gaId:G-XYZ+posthogKey:phc_…+posthogRegion:eu" --no-download-check
```

| サービス                 | `services` での名前        | オプション                                            |
| ------------------------ | -------------------------- | ----------------------------------------------------- |
| Google アナリティクス    | `google-analytics`         | `gaId`                                                |
| Google タグマネージャー  | `google-tag-manager`       | `gtmId`                                               |
| Meta ピクセル            | `meta-pixel`               | `metaPixelId`                                         |
| TikTok ピクセル          | `tiktok-pixel`             | `tiktokPixelId`                                       |
| Plausible                | `plausible`                | `plausibleSrc`（スクリプトの URL）                    |
| Umami                    | `umami`                    | `umamiWebsiteId`、`umamiSrc`（スクリプトの URL）      |
| Microsoft Clarity        | `clarity`                  | `clarityProjectId`                                    |
| Cloudflare Web Analytics | `cloudflare-web-analytics` | `cloudflareToken`                                     |
| Fathom                   | `fathom`                   | `fathomSiteId`                                        |
| Matomo                   | `matomo`                   | `matomoUrl`、`matomoSiteId`                           |
| PostHog                  | `posthog`                  | `posthogKey`、`posthogRegion`（`us` か `eu`）         |
| Mixpanel                 | `mixpanel`                 | `mixpanelToken`、`mixpanelRegion`（`us`、`eu`、`in`） |

サービスはカンマで、オプションは `+` で区切ります。`services:none` ではパッケージだけをインストールします。コミットしていない変更があると止まるので、そのまま進めるときは `--no-git-check` を付けてください。`matomoUrl` などのアドレスをコマンドに書くには、CLI の 1.10 以降が必要です。

## インストール

```sh
npm install svelte-third-parties
```

```sh
pnpm add svelte-third-parties
```

Svelte 5 と Vite が必要です。SvelteKit はなくても使えます。

## Google タグマネージャー

`GoogleTagManager` は、ハイドレーション中に [Google タグマネージャー](https://developers.google.com/tag-platform/tag-manager)のコンテナを読み込みます。すべてのページで読み込むには、ルートレイアウトに追加します。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { GoogleTagManager } from 'svelte-third-parties/google';

  let { children } = $props();
</script>

<GoogleTagManager gtmId="GTM-XYZ" />

{@render children()}
```

データレイヤーにオブジェクトを送るには `sendGTMEvent` を使います。

```svelte
<script>
  import { sendGTMEvent } from 'svelte-third-parties/google';
</script>

<button onclick={() => sendGTMEvent({ event: 'buttonClicked', value: 'xyz' })}>イベントを送る</button>
```

オブジェクトは、最後に表示された `GoogleTagManager` のデータレイヤーに送られます。データレイヤーが複数あるときは、`sendGTMEvent(data, 'dataLayer')` のように 2 つ目の引数で名前を指定します。

| Prop             | 型                                   | 説明                                                                                                                                                                                 |
| ---------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `gtmId`          | `string`                             | GTM のコンテナ ID。通常は `GTM-` で始まります。`gtmScriptUrl` を指定しない場合は必須です。                                                                                           |
| `gtmScriptUrl`   | `string`                             | GTM のスクリプトの URL。サーバーサイドタグや [Google tag gateway](#自分のドメインを通して-google-のタグを使う) で使います。既定値は `https://www.googletagmanager.com/gtm.js` です。 |
| `dataLayer`      | `Record<string, unknown>`            | コンテナの読み込み前にデータレイヤーへ送るオブジェクト。                                                                                                                             |
| `dataLayerName`  | `string`                             | データレイヤーの名前。既定値は `dataLayer` です。`gtmScriptUrl` の `l` パラメーターより優先されます。                                                                                |
| `auth`           | `string`                             | 環境用スニペットの `gtm_auth` パラメーターの値。                                                                                                                                     |
| `preview`        | `string`                             | 環境用スニペットの `gtm_preview` パラメーターの値。                                                                                                                                  |
| `defaultConsent` | `DefaultConsent \| DefaultConsent[]` | 訪問者が選ぶまでの同意の状態。[同意モード](#同意モード)を見てください。                                                                                                              |
| `onBeforeStart`  | `(gtag) => void`                     | 同意のコマンドのあと、ほかのすべてのコマンドより前に実行されます。`gtag('set', 'url_passthrough', true)` などのコマンドに使います。                                                  |
| `trigger`        | `'idle' \| 'interaction'`            | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。                                                                  |
| `nonce`          | `string`                             | script 要素の CSP nonce。                                                                                                                                                            |

## Google アナリティクス

`GoogleAnalytics` は、ハイドレーション中に Google タグ（`gtag.js`）で [Google アナリティクス 4](https://developers.google.com/analytics/devguides/collection/ga4) を読み込みます。すでに Google タグマネージャーを使っている場合は、このコンポーネントを追加せず、タグマネージャー側で設定してください。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { GoogleAnalytics } from 'svelte-third-parties/google';

  let { children } = $props();
</script>

<GoogleAnalytics gaId="G-XYZ" />

{@render children()}
```

イベントを送るには `sendGAEvent` を使います。引数は `gtag()` と同じです。

```svelte
<script>
  import { sendGAEvent } from 'svelte-third-parties/google';
</script>

<button onclick={() => sendGAEvent('event', 'buttonClicked', { value: 'xyz' })}>イベントを送る</button>
```

[拡張計測機能](https://support.google.com/analytics/answer/9216061)が有効で、「ブラウザの履歴イベントに基づくページの変更」が選ばれていれば、クライアント側のページ遷移は Google アナリティクスが自動で計測します。

`page_view` イベントを[自分で送る](https://developers.google.com/analytics/devguides/collection/ga4/views?client_type=gtag#manual_pageviews)場合は、ページ遷移が二重に計測されないように、この設定を外してください。最初のページビューを `GoogleAnalytics` が送らないように、`config={{ send_page_view: false }}` も渡します。

| Prop             | 型                                   | 説明                                                                                                                                                                                                               |
| ---------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `gaId`           | `string`                             | 必須。[測定 ID](https://support.google.com/analytics/answer/12270356)。通常は `G-` で始まります。                                                                                                                  |
| `gaScriptUrl`    | `string`                             | `gtag.js` の URL。サーバーサイドタグや [Google tag gateway](#自分のドメインを通して-google-のタグを使う) で使います。既定値は `https://www.googletagmanager.com/gtag/js` です。                                    |
| `dataLayerName`  | `string`                             | データレイヤーの名前。既定値は `dataLayer` です。                                                                                                                                                                  |
| `debugMode`      | `boolean`                            | [デバッグモード](https://support.google.com/analytics/answer/7201382)を有効にします。                                                                                                                              |
| `config`         | `Record<string, unknown>`            | `send_page_view` や `user_id` など、[`config` コマンドのフィールド](https://developers.google.com/analytics/devguides/collection/ga4/reference/config)。コンポーネントが最初に表示されるときに一度だけ使われます。 |
| `defaultConsent` | `DefaultConsent \| DefaultConsent[]` | 訪問者が選ぶまでの同意の状態。[同意モード](#同意モード)を見てください。                                                                                                                                            |
| `onBeforeStart`  | `(gtag) => void`                     | 同意のコマンドのあと、ほかのすべてのコマンドより前に実行されます。`gtag('set', 'url_passthrough', true)` などのコマンドに使います。                                                                                |
| `trigger`        | `'idle' \| 'interaction'`            | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。                                                                                                |
| `nonce`          | `string`                             | script 要素の CSP nonce。                                                                                                                                                                                          |

同意バナーなど、ほかのスニペットがすでに `window.gtag` を定義している場合は、そのスニペットと同じデータレイヤー名を使ってください。`GoogleAnalytics` は既存の関数を上書きしません。ページを開いたまま `dataLayerName` を変えると、新しいデータレイヤーは空の状態で始まります。そのスニペットの同意コマンドを、もう一度送ってください。

## Meta ピクセル

`MetaPixel` は、ハイドレーション中に [Meta ピクセル](https://developers.facebook.com/docs/meta-pixel)を読み込み、`PageView` を送ります。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { MetaPixel } from 'svelte-third-parties/meta';

  let { children } = $props();
</script>

<MetaPixel pixelId="1234567890" />

{@render children()}
```

イベントは `sendMetaEvent` で送ります。引数は `fbq()` と同じです。

```svelte
<script>
  import { sendMetaEvent } from 'svelte-third-parties/meta';
</script>

<button onclick={() => sendMetaEvent('track', 'Purchase', { value: 10, currency: 'USD' })}>購入する</button>
```

クライアント側のページ遷移では、Meta ピクセルが自分で `PageView` を送ります。`afterNavigate` で送る必要はありません。

複数のピクセルを使う場合は、ピクセルごとにコンポーネントを置きます。`track` はすべてのピクセルに、`trackSingle` は 1 つのピクセルにイベントを送ります。

| Prop             | 型                        | 説明                                                                                                                                                                                            |
| ---------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pixelId`        | `string`                  | 必須。ピクセル ID（データセット ID とも呼ばれます）。                                                                                                                                           |
| `userData`       | `Record<string, string>`  | [詳細マッチング](https://developers.facebook.com/docs/meta-pixel/advanced/advanced-matching)に使う顧客の情報。例は `{ em: email }`。コンポーネントが最初に表示されるときに 1 回だけ読まれます。 |
| `defaultConsent` | `'granted' \| 'denied'`   | 訪問者が選ぶまでの同意の状態。[ピクセルの同意](#ピクセルの同意)を参照してください。                                                                                                             |
| `onBeforeStart`  | `(fbq) => void`           | `init` コマンドの前に実行されます。`fbq('dataProcessingOptions', ['LDU'], 0, 0)` などに使います。                                                                                               |
| `trigger`        | `'idle' \| 'interaction'` | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を参照してください。                                                                         |
| `nonce`          | `string`                  | script 要素に付ける CSP の nonce。                                                                                                                                                              |

## TikTok ピクセル

`TikTokPixel` は、ハイドレーション中に [TikTok ピクセル](https://ads.tiktok.com/help/article/tiktok-pixel)を読み込み、ページビューを送ります。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { TikTokPixel } from 'svelte-third-parties/tiktok';

  let { children } = $props();
</script>

<TikTokPixel pixelId="ABC123" />

{@render children()}
```

`ttq` のメソッドは `sendTikTokEvent` で呼びます。最初の引数がメソッドの名前です。`ttq.track('Purchase', …)` は次のように書きます。

```svelte
<script>
  import { sendTikTokEvent } from 'svelte-third-parties/tiktok';
</script>

<button onclick={() => sendTikTokEvent('track', 'Purchase', { value: 10, currency: 'USD' })}>購入する</button>
```

クライアント側のページ遷移は、通常は TikTok ピクセルが自分で数えます。[TikTok Pixel Helper](https://ads.tiktok.com/help/article/tiktok-pixel-helper-2.0) で確かめてください。数えられていない場合は、`afterNavigate` で `sendTikTokEvent('page')` を呼びます。

複数のピクセルを使う場合は、ピクセルごとにコンポーネントを置きます。イベントはすべてのピクセルに送られます。

| Prop             | 型                        | 説明                                                                                                                                            |
| ---------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `pixelId`        | `string`                  | 必須。ピクセル ID。                                                                                                                             |
| `scriptUrl`      | `string`                  | `events.js` の URL。ピクセルのベースコードの URL が既定値と違う場合に指定します。既定値は `https://analytics.tiktok.com/i18n/pixel/events.js`。 |
| `defaultConsent` | `'granted' \| 'denied'`   | 訪問者が選ぶまでの同意の状態。[ピクセルの同意](#ピクセルの同意)を参照してください。                                                             |
| `onBeforeStart`  | `(ttq) => void`           | ページビューを送る前に実行されます。`ttq.identify({ email })` などに使います。                                                                  |
| `trigger`        | `'idle' \| 'interaction'` | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を参照してください。                         |
| `nonce`          | `string`                  | script 要素に付ける CSP の nonce。                                                                                                              |

## Plausible

`PlausibleProvider` は、ハイドレーション中に [Plausible](https://plausible.io) を読み込みます。props は [`next-plausible`](https://github.com/4lejandrito/next-plausible) 4 と同じです。スクリプトの URL は、Plausible のサイト設定で確かめてください。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { PlausibleProvider } from 'svelte-third-parties/plausible';

  let { children } = $props();
</script>

<PlausibleProvider src="https://plausible.io/js/pa-XXXXX.js" />

{@render children()}
```

`usePlausible` は、[カスタムイベント](https://plausible.io/docs/custom-event-goals)を送る関数を返します。

```svelte
<script>
  import { usePlausible } from 'svelte-third-parties/plausible';

  const plausible = usePlausible();
</script>

<button onclick={() => plausible('Signup', { props: { plan: 'pro' } })}>登録</button>
```

スクリプトを読み込む前のイベントは、読み込みを待って送られます。広告ブロッカーがスクリプトを止めた場合、イベントは送られませんが、エラーにはならず、`callback` も実行されます。`usePlausible<{ Signup: { plan: string }; Left: never }>()` のようにイベントの型を渡すと、TypeScript が名前とプロパティを確かめます。

| Prop          | 型                        | 説明                                                                                                                                                                                                                             |
| ------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src`         | `string`                  | 必須。スクリプトの URL。                                                                                                                                                                                                         |
| `init`        | `object`                  | `plausible.init()` の[オプション](https://plausible.io/docs/script-extensions#plausibleinit-configuration)。`customProperties`、`hashBasedRouting`、`endpoint` など。コンポーネントが最初に表示されるときに 1 回だけ読まれます。 |
| `enabled`     | `boolean`                 | `false` にすると何も読み込みません。すでに動いているスクリプトは止まりません。既定値は `true`。                                                                                                                                  |
| `trigger`     | `'idle' \| 'interaction'` | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を参照してください。スクリプトは数 KB なので、ほとんどのサイトでは不要です。                                                  |
| `integrity`   | `string`                  | スクリプトのハッシュ。自分のサーバーに置いたファイルなど、内容が変わらないものだけに使ってください。                                                                                                                             |
| `nonce`       | `string`                  | script 要素に付ける CSP の nonce。                                                                                                                                                                                               |
| `scriptProps` | `object`                  | script 要素に付けるそのほかの属性。                                                                                                                                                                                              |

`plausible()` の 2 つ目の引数には、次のオプションを渡せます。

| オプション    | 型                                     | 説明                                                                                  |
| ------------- | -------------------------------------- | ------------------------------------------------------------------------------------- |
| `props`       | `object`                               | イベントの[カスタムプロパティ](https://plausible.io/docs/custom-props/introduction)。 |
| `revenue`     | `{ currency: string, amount: number }` | [売上の目標](https://plausible.io/docs/ecommerce-revenue-tracking)に使う金額。        |
| `u`           | `string`                               | ページのアドレスの代わりに記録するアドレス。                                          |
| `interactive` | `boolean`                              | `false` にすると、このイベントだけの訪問は直帰のままになります。                      |
| `callback`    | `(result?) => void`                    | イベントを送ったあとに実行されます。送れなかったときも、結果なしで実行されます。      |

- Plausible は `localhost` での訪問を数えません。数えるには `init` で `captureOnLocalhost` を設定します。ほかのホストに置いたプレビューは数えられるので、除くには `enabled` を使ってください。
- `customProperties` には関数も渡せます。ページビューとイベントのたびに実行されるので、変わる値を返せます。
- クライアント側のページ遷移も数えられます。SvelteKit のハッシュルーターでは `hashBasedRouting` を設定してください。パスの代わりに、ハッシュの変化を数えます。
- 開発中は、SvelteKit が `history_api_conflict` という警告を 1 回出します。Plausible と Umami が、遷移を検知するために `history.pushState` を置き換えるためです。遷移は問題なく動き、本番用のビルドでは警告も出ません。
- 3.1 より前のセルフホスト版などの古いスクリプトは、`init` ではなく URL と属性で設定します。例は `<PlausibleProvider src="https://plausible.example.com/js/script.js" scriptProps={{ 'data-domain': 'example.com' }} />` です。

### `next-plausible` からの移行

`PlausibleProvider` と `usePlausible` を `svelte-third-parties/plausible` からインポートします。`PlausibleProvider` はデフォルトエクスポートではありません。バージョン 3 から移行する場合、オプションは `next-plausible` の[移行ガイド](https://github.com/4lejandrito/next-plausible/blob/master/MIGRATION.md)に従って書き換えてください。

- `enabled` の既定値は `true` です。`next-plausible` は本番環境以外で自動的に止まりますが、このパッケージは環境を判定できません。必要な場合は、条件を自分で渡してください。
- `withPlausibleProxy` は [`createProxy`](#自分のドメインを通すアクセス解析) に変えます。オプションは同じで、`plausible` に渡します。`PlausibleProvider` はプロキシのパスを知らないため、`src` と `init` の `endpoint` に渡してください。
- `scriptProps` の属性は、`crossorigin` のように HTML の名前で書きます。

## Umami

`UmamiAnalytics` は、ハイドレーション中に [Umami](https://umami.is) を読み込みます。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { UmamiAnalytics } from 'svelte-third-parties/umami';

  let { children } = $props();
</script>

<UmamiAnalytics websiteId="XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX" />

{@render children()}
```

自分のサーバーで動かしている場合は、そのスクリプトの URL を `src` に渡します。

`umami` には、[Umami の関数](https://umami.is/docs/tracker-functions)のうち `track`、`identify`、`captureException` があります。

```svelte
<script>
  import { umami } from 'svelte-third-parties/umami';
</script>

<button onclick={() => umami.track('signup', { plan: 'pro' })}>登録</button>
```

`window.umami` の関数と違い、スクリプトを読み込む前にも呼べます。広告ブロッカーがスクリプトを止めても、エラーになりません。`data-umami-event` 属性も、スクリプトを読み込んだあとは使えます。

| Prop         | 型                                   | 説明                                                                                                                                                                                       |
| ------------ | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `websiteId`  | `string`                             | 必須。Umami のウェブサイト ID。                                                                                                                                                            |
| `src`        | `string`                             | スクリプトの URL。既定値は `https://cloud.umami.is/script.js`。                                                                                                                            |
| `beforeSend` | `(type, payload) => payload \| null` | 送信の前に実行されます。送る内容を返すか、`null` を返して送信をやめます。内容は変更できます。非同期の関数には Umami 3 が必要です。2.18 より前の Umami はこの関数を無視し、すべて送ります。 |
| `trigger`    | `'idle' \| 'interaction'`            | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を参照してください。スクリプトは数 KB なので、ほとんどのサイトでは不要です。            |
| `nonce`      | `string`                             | script 要素に付ける CSP の nonce。                                                                                                                                                         |

そのほかの [Umami のオプション](https://umami.is/docs/tracker-configuration)は、キャメルケースの props で渡します。たとえば `data-exclude-search="true"` は `excludeSearch` です。使えるのは `hostUrl`、`domains`、`tag`、`distinctId`、`autoTrack`、`autoPageview`、`excludeSearch`、`excludeHash`、`doNotTrack`、`performance`、`errors`、`release`、`environment`、`salt`、`saltRotation`、`fetchCredentials` です。Umami は、スクリプトを読み込むときに 1 回だけ読みます。新しいバージョンが必要なものもあり、Umami のドキュメントに書かれています。

- Umami は `localhost` やプレビューでの訪問も数えます。`domains={['example.com', 'www.example.com']}` のように、数えるホストを `domains` に渡してください。
- クライアント側のページ遷移も数えられます。開発中は、SvelteKit が `history_api_conflict` という警告を 1 回出します。詳しくは [Plausible](#plausible) を参照してください。
- 1 つのページで使えるウェブサイト ID は 1 つです。ページにすでに Umami のスクリプトがある場合、`UmamiAnalytics` はそのスクリプトを、その設定のまま使います。
- 通信を自分のサイトに通す方法は、[自分のドメインを通すアクセス解析](#自分のドメインを通すアクセス解析)を参照してください。

## Fathom

`FathomAnalytics` は、ハイドレーション中に [Fathom](https://usefathom.com) を読み込みます。Fathom が自動で数えるのは最初のページだけなので、ページを移動するたびに `trackPageview` を呼びます。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { afterNavigate } from '$app/navigation';
  import { FathomAnalytics, trackPageview } from 'svelte-third-parties/fathom';

  let { children } = $props();

  // `enter` は最初のページ。Fathom が自動で数える
  afterNavigate(({ type }) => {
    if (type !== 'enter') trackPageview();
  });
</script>

<FathomAnalytics siteId="ABCDEFGH" />

{@render children()}
```

`spa` オプションを使うと Fathom が遷移を自動で数えますが、SvelteKit には向きません。Fathom は、アドレスが変わった時点ですぐに数えます。`<link rel="canonical">` のあるページでは、その時点でまだ前のページの値が残っているため、前のページがもう一度数えられます。ページ内リンクや [shallow routing](https://svelte.dev/docs/kit/shallow-routing) も数えられます。

関数の名前と引数は [`fathom-client`](https://github.com/derrickreimer/fathom-client) と同じです。

```svelte
<script>
  import { trackEvent } from 'svelte-third-parties/fathom';
</script>

<button onclick={() => trackEvent('Sign up', { _value: 100 })}>登録</button>
```

| 関数                                            | 説明                                                                                                                   |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `trackEvent(name, { _value })`                  | [イベント](https://usefathom.com/docs/events/overview)を送ります。`_value` は金額で、単位はセントです。                |
| `trackPageview({ url, referrer })`              | ページビューを数えます。引数がなければ、今のページを数えます。                                                         |
| `setSite(siteId)`                               | 以後のデータを別のサイトに送ります。                                                                                   |
| `blockTrackingForMe()`、`enableTrackingForMe()` | このブラウザでの計測を止める関数と、再開する関数。自分の訪問を除くときに使います。Fathom が `alert` で結果を示します。 |
| `isTrackingEnabled()`                           | `blockTrackingForMe()` のあとは `false` を返します。                                                                   |
| `load(siteId, options)`                         | コンポーネントを使わずに Fathom を読み込みます。オプションは、下の表から `siteId`、`trigger`、`nonce` を除いたもの。   |

スクリプトを読み込む前の呼び出しは、読み込みを待って実行されます。広告ブロッカーがスクリプトを止めた場合は、何も起こりません。

| Prop                                 | 型                              | 説明                                                                                                                                                                            |
| ------------------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `siteId`                             | `string`                        | 必須。Fathom のサイト ID。                                                                                                                                                      |
| `auto`                               | `boolean`                       | `false` にすると、最初のページを自動で数えません。その場合は上の例の `type` の条件を外し、`trackPageview` で数えます。既定値は `true`。                                         |
| `canonical`                          | `boolean`                       | `false` にすると、`<link rel="canonical">` ではなく、ページのアドレスを送ります。既定値は `true`。                                                                              |
| `honorDNT`                           | `boolean`                       | ブラウザが追跡の拒否を設定している場合に、何も送りません。                                                                                                                      |
| `includedDomains`、`excludedDomains` | `string[]`                      | 数えるホストと、数えないホスト。Fathom の[ファイアウォール](https://usefathom.com/docs/script/firewall)でも同じ設定ができます。                                                 |
| `spa`                                | `'auto' \| 'history' \| 'hash'` | 遷移を数えます。上の説明を参照してください。SvelteKit を使わず、ルーターから遷移の通知を受け取れないアプリに向きます。                                                          |
| `url`                                | `string`                        | スクリプトの URL。既定値は `https://cdn.usefathom.com/script.js`。                                                                                                              |
| `trigger`                            | `'idle' \| 'interaction'`       | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を参照してください。スクリプトは数 KB なので、ほとんどのサイトでは不要です。 |
| `nonce`                              | `string`                        | script 要素に付ける CSP の nonce。                                                                                                                                              |

- Fathom は `localhost` やプレビューでの訪問も数えます。除くには、Fathom のファイアウォールか上の prop で設定してください。
- ページにすでに Fathom のスクリプトがある場合、`FathomAnalytics` はそのスクリプトを、その設定のまま使います。

### `fathom-client` からの移行

`svelte-third-parties/fathom` からインポートします。`import * as Fathom` の書き方も使えます。関数とオプションの名前はすべて同じです。`Fathom.load()` はそのまま残すことも、コンポーネントに置き換えることもできます。

- ルートの変更後に `trackPageview` を呼んでいるコードは、上の例のように `afterNavigate` に置き換えます。
- スクリプトを読み込む前に引数なしで呼んだ `trackPageview()` が、同じページを二重に数えることはありません。`auto` を `false` にした場合は、スクリプトを読み込んだ時点で開いているページを数えます。

## Matomo

`MatomoAnalytics` は、ハイドレーション中に [Matomo](https://matomo.org) を読み込みます。対応しているのはバージョン 4 以降です。Matomo が自動で数えるのは最初のページだけなので、ページを移動するたびに `trackPageView` を呼びます。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { afterNavigate } from '$app/navigation';
  import { MatomoAnalytics, trackPageView } from 'svelte-third-parties/matomo';

  let { children } = $props();

  // `enter` は最初のページ。コンポーネントが数える
  afterNavigate(({ type }) => {
    if (type !== 'enter') trackPageView();
  });
</script>

<MatomoAnalytics url="https://matomo.example.com" siteId="1" />

{@render children()}
```

Matomo Cloud では、`url` に `https://example.matomo.cloud` のようなアカウントのアドレスを渡します。外部サイトへのリンクとダウンロードのクリックも数えます。

```svelte
<script>
  import { sendEvent } from 'svelte-third-parties/matomo';
</script>

<button onclick={() => sendEvent({ category: 'Newsletter', action: 'Sign up' })}>登録</button>
```

| 関数                                           | 説明                                                                                                                                                                              |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sendEvent({ category, action, name, value })` | [イベント](https://matomo.org/guide/reports/event-tracking/)を送ります。`name` と `value`（数値）は省略できます。                                                                 |
| `trackPageView({ href, documentTitle })`       | ページビューを数えます。引数がなければ、今のページを数えます。直前に見ていたページも Matomo に伝えます。                                                                          |
| `push([command, ...values])`                   | Matomo の[コマンド](https://developer.matomo.org/api-reference/tracking-javascript)をそのまま渡します。`push(['setUserId', '42'])` や `push(['trackGoal', 1])` のように使います。 |

スクリプトを読み込む前の呼び出しは、読み込みを待って実行されます。広告ブロッカーがスクリプトを止めた場合は、何も起こりません。コンポーネントを表示する前の呼び出しは、警告を出して破棄します。同意の前の操作が、あとから送られないようにするためです。

| Prop                              | 型                        | 説明                                                                                                                                              |
| --------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`                             | `string`                  | 必須。Matomo のアドレス。                                                                                                                         |
| `siteId`                          | `string \| number`        | 必須。Matomo のサイト ID。                                                                                                                        |
| `auto`                            | `boolean`                 | `false` にすると、最初のページをコンポーネントが数えません。その場合は上の例の `type` の条件を外し、`trackPageView` で数えます。既定値は `true`。 |
| `onInitialization`                | `() => void`              | 最初のページビューの前に実行されます。`push(['setCustomDimension', 1, 'member'])` のように、先に渡す必要のあるコマンドに使います。                |
| `disableCookies`                  | `boolean`                 | Cookie を使わずに数えます。                                                                                                                       |
| `enableHeartBeatTimer`            | `boolean`                 | ページの滞在時間をより正確に測ります。訪問者がページを離れたときや、別のウィンドウに移ったときに、リクエストをもう 1 つ送ります。                 |
| `heartBeatTimerInterval`          | `number`                  | このリクエストを送る条件。前のリクエストからこの秒数が過ぎていれば送ります。既定値は `15`。Matomo の最小値は 5。                                  |
| `jsTrackerFile`、`phpTrackerFile` | `string`                  | `url` の下にある Matomo の 2 つのファイルの名前。既定値は `matomo.js` と `matomo.php`。                                                           |
| `trigger`                         | `'idle' \| 'interaction'` | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を参照してください。                           |
| `nonce`                           | `string`                  | script 要素に付ける CSP の nonce。                                                                                                                |

- `push` に渡すコマンドのつづりを確かめてください。Matomo は、知らないコマンドを受け取るとエラーを投げます。スクリプトを読み込む前に渡した場合は、計測全体が止まります。
- `MatomoAnalytics` は 1 ページに 1 つだけ使います。すべてのトラッカーが同じコマンドを受け取るためです。別のサイトにも送るには、`onInitialization` で `push(['addTracker', 'https://matomo.example.com/matomo.php', '2'])` を呼びます。

### Matomo の同意

訪問者が同意するまで何も送らず、Cookie も保存しないようにするには、最初のページビューの前に `requireConsent` を呼びます。

```svelte
<script>
  import { MatomoAnalytics, push } from 'svelte-third-parties/matomo';
</script>

<MatomoAnalytics url="https://matomo.example.com" siteId="1" onInitialization={() => push(['requireConsent'])} />

<button onclick={() => push(['rememberConsentGiven'])}>アクセス解析を許可する</button>
<button onclick={() => push(['forgetConsentGiven'])}>アクセス解析を拒否する</button>
```

- `rememberConsentGiven` は、選択を Cookie に保存し、次の訪問でも使います。`setConsentGiven` が有効なのは、次にページ全体を読み込むまでです。
- すべての訪問を数え、Cookie だけを同意のあとにするには、代わりに `requireCookieConsent`、`rememberCookieConsentGiven`、`forgetCookieConsentGiven` を使います。
- `requireConsent` を使うと、Matomo 自体は読み込まれ、同意した時点で開いているページだけが送られます。それが最初のページでなければ、どのサイトから来たかは失われます。同意のあとに `{#if}` の中でコンポーネントを表示すれば、この情報は残り、同意の前は何も読み込みません。最初のページのアドレスに付いていたキャンペーンの情報は、どちらの方法でも失われます。

### Matomo Tag Manager

`MatomoTagManager` は、Matomo の[タグマネージャー](https://matomo.org/guide/tag-manager/)のコンテナを読み込みます。コンテナにページビューを数える「Matomo Analytics」タグがあるときは、`MatomoAnalytics` の代わりに使ってください。両方を使うと、すべてのページが二重に数えられます。このタグがないときは、Matomo の画面で追加するか、`MatomoAnalytics` も残してください。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { afterNavigate } from '$app/navigation';
  import { MatomoTagManager, pushTagManager } from 'svelte-third-parties/matomo';

  let { children } = $props();

  // コンテナは、読み込まれると `window.MatomoTagManager` を設定する
  afterNavigate(({ type }) => {
    if (type !== 'enter' && 'MatomoTagManager' in window) pushTagManager({ event: 'navigation' });
  });
</script>

<MatomoTagManager url="https://matomo.example.com" containerId="aBcDeF12" />

{@render children()}
```

コンテナが自動で数えるのは、読み込まれたときに開いているページだけです。そのあとのページも数えるには、Matomo の画面でコンテナを次のように変えます。

1. 種類が「Custom Event」のトリガーを追加し、イベント名を `navigation` にします。
2. ページビューを数えている「Matomo Analytics」タグに、「Pageview」トリガーと並べてこのトリガーを追加します。
3. 同じタグの「Custom Title」を `{{PageTitle}}`、「Custom URL」を `{{PageUrl}}` にします。設定しないと、最初のページのタイトルとアドレスがもう一度送られます。

コンテナが読み込まれる前に `navigation` を渡さないでください。読み込まれたときに開いているページが、渡した回数だけ余分に数えられます。

「History Change」トリガーは SvelteKit には向きません。新しいページのタイトルに変わる前に実行されるためです。

`pushTagManager` は、`pushTagManager({ event: 'sign-up', plan: 'pro' })` のようにコンテナへデータを渡します。コンポーネントを表示する前に渡したデータは、コンテナの読み込みを待ちます。同意のあとに表示する場合も同じです。

| Prop           | 型                        | 説明                                                                                                                                                                                                                       |
| -------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`          | `string`                  | Matomo のアドレス。                                                                                                                                                                                                        |
| `containerId`  | `string`                  | コンテナの ID。                                                                                                                                                                                                            |
| `containerUrl` | `string`                  | 上の 2 つの代わりに渡す、コンテナのアドレス。Matomo Cloud と、本番以外の環境で使います。`https://cdn.matomo.cloud/example.matomo.cloud/container_aBcDeF12.js` のようなアドレスが、インストール用のコードに書かれています。 |
| `trigger`      | `'idle' \| 'interaction'` | コンテナの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を参照してください。                                                                                                      |
| `nonce`        | `string`                  | script 要素に付ける CSP の nonce。                                                                                                                                                                                         |

### 自分のドメインを通して Matomo を使う

コンテンツブロッカーは Matomo への通信を止めます。SvelteKit では、[`createProxy`](#自分のドメインを通すアクセス解析) を使うと自分のサイトを通せます。

```js
// src/hooks.server.js
import { MATOMO_TOKEN } from '$app/env/private';
import { createProxy } from 'svelte-third-parties/proxy';

export const handle = createProxy({
  matomo: { path: '/otter', url: 'https://matomo.example.com', token_auth: MATOMO_TOKEN }
});
```

```svelte
<MatomoAnalytics url="/otter" siteId="1" jsTrackerFile="script.js" phpTrackerFile="send" />
```

[`$app/env/private`](https://svelte.dev/docs/kit/environment-variables) は SvelteKit 3 の書き方で、変数を `src/env.ts` で宣言しておきます。SvelteKit 2 では `$env/static/private` から読み込みます。

Matomo には、訪問者の IP アドレスを伝える必要があります。伝えないと、Matomo に届くのはサイトのサーバーのアドレスです。複数の訪問者が 1 人と数えられることがあり、国も正しく出ません。新しく入れた Matomo 6 は、クラウド事業者のアドレスから届く計測を捨てます。サイトをクラウドで動かしている場合は、何も数えられないことがあります。伝える方法は 2 つあります。

- `token_auth` に、サイトの「write」権限がある[トークン](https://matomo.org/faq/general/faq_114/)を渡します。作るときに「Only allow secure requests」を有効にしてください。Matomo 5 までのトークンは、ユーザーの権限をすべて引き継ぎます。その場合は、ほかの権限がないユーザーで作ってください。設定ファイルを変えられない Matomo Cloud では、この方法を使います。
- 自分で運用している Matomo では、`token_auth` を省き、`config/config.ini.php` の `[General]` の下に `proxy_client_headers[] = HTTP_X_FORWARDED_FOR` と書くこともできます。この場合、Matomo に直接つながる人は誰でもアドレスを偽れます。Matomo の手前に別のサーバーがあるときは、[プロキシについての説明](https://matomo.org/faq/how-to-install/faq_98/)を読んでください。

設定が終わったら、Matomo の訪問ログで、自分の訪問に自分の IP アドレスの先頭部分が出ているかを確かめてください。トークンが間違っているか、閲覧しかできないものだと、Matomo は計測を断ります。断られた計測はサーバーのログに残りますが、ブラウザがいくつかをまとめて送ったものは残りません。

- トークンの送り先は Matomo だけで、ブラウザには渡りません。訪問者が別のアドレス、日時、場所を名乗る計測にはトークンを付けないため、Matomo はその内容を信用しません。
- 通るのは、スクリプト、計測、コンテナ、ヒートマップとセッション録画の設定だけです。管理画面など、Matomo のほかのページは通りません。
- ヒートマップとセッション録画の設定のアドレスは、どのパスでもブロックリストの対象です。リストを使う訪問者では、どちらも動きません。

自分で運用している Matomo のタグマネージャーのコンテナも、`<MatomoTagManager url="/otter" containerId="aBcDeF12" />` のように同じパスを使えます。計測はコンテナに書かれたアドレスに送られるので、種類が「Matomo Configuration」の変数も変えてください。

1. 「Matomo URL」を `/otter` にします。
2. 「Tracking Request Target Path」を「Custom」、「Custom Tracking Request Target Path」を `send` にします。
3. 「Bundle Tracker」は有効のままにします。

Matomo Cloud のコンテナは別のホストから届くため、プロキシを通りません。

### React 用の Matomo ライブラリからの移行

[`@socialgouv/matomo-next`](https://github.com/SocialGouv-OpenSource/matomo-next) からの移行では、`push`、`sendEvent`、`pushTagManager` の名前と引数はそのまま使えます。

- `trackAppRouter()` や `trackPagesRouter()` と、それを囲む `useEffect` は、上の例のように `MatomoAnalytics` と `afterNavigate` に置き換えます。上の表にあるオプションは、同じ名前の prop です。
- `initTagManager()` は、同じオプションのまま `MatomoTagManager` に置き換えます。
- `excludeUrlsPatterns`、`cleanUrl`、`onRouteChangeStart`、`onRouteChangeComplete` に当たるものはありません。`auto={false}` を指定し、`trackPageView` を呼ぶかどうかと、渡す `href` を `afterNavigate` の中で決めてください。数えないページで送ったイベントは、最後に数えたページのものになります。
- `searchKeyword` と `searchRoutes` に当たるものもありません。[サイト内検索](https://matomo.org/guide/reports/site-search/)は Matomo が自動で見つけるためです。Matomo は、ページのアドレスから `q`、`query`、`search` などのパラメーターを探します。別の名前を使っている場合は、Matomo のサイトの設定に追加してください。
- A/B テストとヒートマップは Matomo の有料プラグインです。プラグインのコマンドを `push` に渡してください。
- `withMatomoProxy` は [`createProxy`](#自分のドメインを通して-matomo-を使う) に置き換え、`matomoUrl` を `url` に渡します。パスは自動で決まらないため、`path` に自分で指定してください。

`@datapunt/matomo-tracker-react` からの移行では、`createInstance()`、`MatomoProvider`、`useMatomo()` を、`MatomoAnalytics` と上の関数に置き換えます。`urlBase` は `url`、`trackEvent` は `sendEvent`、`pushInstruction('name', value)` は `push(['name', value])` になります。`userId` と `customDimensions` は、ページビューの前に `push(['setUserId', …])` と `push(['setCustomDimension', id, value])` で設定します。

## Microsoft Clarity

`MicrosoftClarity` は、ハイドレーション中に [Microsoft Clarity](https://clarity.microsoft.com) を読み込みます。Clarity は、訪問者の操作を録画し、ヒートマップを作るサービスです。プロジェクト ID は、Clarity のプロジェクトの設定にあります。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { MicrosoftClarity } from 'svelte-third-parties/clarity';

  let { children } = $props();
</script>

<MicrosoftClarity projectId="XXXXXXXXXX" />

{@render children()}
```

`Clarity` には [`@microsoft/clarity`](https://www.npmjs.com/package/@microsoft/clarity) の関数があります。スクリプトを読み込む前の呼び出しは、読み込みを待って実行されます。

```svelte
<script>
  import { Clarity } from 'svelte-third-parties/clarity';
</script>

<button onclick={() => Clarity.event('signup')}>登録</button>
```

| 関数                                                                 | 説明                                                                                                            |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `event(name)`                                                        | 独自のイベントを送ります。                                                                                      |
| `setTag(key, value)`                                                 | 絞り込みに使うタグを付けます。`value` は文字列か、文字列の配列です。                                            |
| `identify(customId, customSessionId?, customPageId?, friendlyName?)` | 訪問者に独自の ID を付けます。Clarity は `customId` をハッシュ化しますが、`friendlyName` はそのまま表示します。 |
| `upgrade(reason)`                                                    | このセッションを優先して録画するよう、Clarity に伝えます。                                                      |
| `consentV2({ ad_Storage, analytics_Storage })`                       | 訪問者の選択を、それぞれ `granted` か `denied` で伝えます。引数がなければ、両方を許可します。                   |
| `consent(allowed)`                                                   | `consentV2` の前の版。Microsoft は廃止を予定しています。                                                        |
| `init(projectId)`                                                    | コンポーネントを使わずに Clarity を読み込みます。                                                               |

Clarity は、クライアント側の遷移のたびに新しいページとして記録を始めます。前のページのタグと ID は引き継がれません。すべてのページに付けるものは `afterNavigate` で設定してください。`afterNavigate` は最初のページでも実行されます。

```svelte
<script>
  import { afterNavigate } from '$app/navigation';
  import { Clarity } from 'svelte-third-parties/clarity';

  let { data } = $props();

  afterNavigate(() => {
    if (data.user) Clarity.identify(data.user.id);
    Clarity.setTag('plan', data.user?.plan ?? 'none');
  });
</script>
```

| Prop             | 型                        | 説明                                                                                                                    |
| ---------------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `projectId`      | `string`                  | 必須。Clarity のプロジェクト ID。                                                                                       |
| `defaultConsent` | `'granted' \| 'denied'`   | 訪問者が選ぶまでの同意の状態。[Clarity の同意](#clarity-の同意)を参照してください。                                     |
| `trigger`        | `'idle' \| 'interaction'` | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を参照してください。 |
| `nonce`          | `string`                  | script 要素に付ける CSP の nonce。                                                                                      |

- プロジェクト ID が間違っていても、エラーは出ません。ブラウザのネットワークパネルで、`clarity.ms/collect` への通信があるかを確かめてください。
- 1 つのページで使えるプロジェクトは 1 つです。2 つ目は無視されます。
- Clarity は、ページの中の機密性の高い内容を録画で隠します。ほかの要素も隠すには、[`data-clarity-mask="true"`](https://learn.microsoft.com/clarity/setup-and-installation/clarity-masking) を付けます。
- Microsoft は、18 歳未満を対象とするサイトでの Clarity の利用を認めていません。
- 開発中は、SvelteKit が `history_api_conflict` という警告を 1 回出します。詳しくは [Plausible](#plausible) を参照してください。

### Clarity の同意

欧州経済領域、イギリス、スイスからの訪問者について、Clarity のすべての機能を使うには[同意](https://learn.microsoft.com/clarity/setup-and-installation/clarity-consent-api-v2)が必要です。`defaultConsent="denied"` を指定し、訪問者が選んだら `Clarity.consentV2` を呼びます。

```svelte
<script>
  import { Clarity, MicrosoftClarity } from 'svelte-third-parties/clarity';

  const tell = (state) => Clarity.consentV2({ ad_Storage: 'denied', analytics_Storage: state });

  // Clarity が動き出す前に実行されるので、最初のページから保存済みの選択に従う
  $effect.pre(() => {
    const saved = localStorage.getItem('clarity');
    if (saved) tell(saved);
  });

  function choose(state) {
    localStorage.setItem('clarity', state);
    tell(state);
  }
</script>

<MicrosoftClarity projectId="XXXXXXXXXX" defaultConsent="denied" />

<button onclick={() => choose('granted')}>アクセス解析を許可する</button>
<button onclick={() => choose('denied')}>アクセス解析を拒否する</button>
```

- 同意が拒否されていても、Clarity は Cookie を使わずに記録します。その場合、同じ訪問のページどうしは結び付けられません。同意の前に何も読み込まないようにするには、コンポーネントを `{#if}` の中に置きます。
- プロジェクトの設定で Cookie がオンになっていると、`defaultConsent="denied"` でも、Clarity は開始時に Cookie を 1 つ書き、すぐに消します。書かせないようにするには、その設定をオフにします。オフにすると、Clarity は同意のあとにだけ Cookie を設定します。
- ページで Google の[同意モード](#同意モード)を使っている場合、Clarity はそちらにも従います。Google 側の `granted` は、`consentV2` の `denied` より優先されます。両方に同じ選択を伝えてください。

### `@microsoft/clarity` からの移行

インポートを `import { Clarity } from 'svelte-third-parties/clarity'` に変えます。関数の名前と引数はすべて同じです。`Clarity.init()` はそのまま残すことも、コンポーネントに置き換えることもできます。

## Cloudflare Web Analytics

`CloudflareWebAnalytics` は [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/) を読み込みます。訪問数と、ページの表示の速さを計測するサービスです。

サイトが Cloudflare のプロキシを通っている場合と、Cloudflare Pages で動いている場合、このコンポーネントは不要です。ダッシュボードで Web Analytics をオンにすると、Cloudflare がスクリプトを追加します。それ以外のサイトでは、「Manage site」に表示されるコードからトークンを取り出して渡します。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { CloudflareWebAnalytics } from 'svelte-third-parties/cloudflare-web-analytics';

  let { children } = $props();
</script>

<CloudflareWebAnalytics token="XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX" />

{@render children()}
```

| Prop      | 型                        | 説明                                                                                                                    |
| --------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `token`   | `string`                  | 必須。Cloudflare Web Analytics のサイトのトークン。                                                                     |
| `spa`     | `boolean`                 | `false` にすると、最初のページだけを数えます。既定値は `true`。                                                         |
| `trigger` | `'idle' \| 'interaction'` | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を参照してください。 |
| `nonce`   | `string`                  | script 要素に付ける CSP の nonce。                                                                                      |

- クライアント側のページ遷移も数えられます。ハッシュだけが変わる遷移も含みます。
- Cloudflare Web Analytics には独自のイベントを送る機能がないため、そのための関数もありません。
- ページにすでに Cloudflare のスクリプトがある場合、`CloudflareWebAnalytics` は何も追加しません。

## PostHog

`PostHogProvider` は [PostHog](https://posthog.com) を起動します。ページビュー、イベント、機能フラグ、セッションの録画、アンケートに使えます。コンポーネントと関数の名前や prop は [`@posthog/react`](https://posthog.com/docs/libraries/react) と同じです。`posthog-js` の 1.336.0 以上を使うので、このパッケージと一緒にインストールしてください。

```sh
npm install posthog-js
```

新しい pnpm では、`posthog-js` が使う `core-js` のインストールスクリプトを許可するかどうか決めるまで、インストールが止まります。このスクリプトはメッセージを表示するだけなので、`pnpm approve-builds '!core-js'` で拒否できます。

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { afterNavigate } from '$app/navigation';
  import { posthog, PostHogProvider } from 'svelte-third-parties/posthog';

  let { children } = $props();

  afterNavigate(() => {
    posthog.capture('$pageview');
  });
</script>

<PostHogProvider
  apiKey="phc_…"
  options={{
    api_host: 'https://us.i.posthog.com',
    defaults: '2026-08-30',
    capture_pageview: false,
    capture_pageleave: true
  }}
>
  {@render children()}
</PostHogProvider>
```

PostHog は遷移を自動で数えられますが、SvelteKit では新しいページが表示される前に数えるため、前のページのタイトルが送られます。そこで上の例では、自動の計測を止めて `afterNavigate` でページビューを送っています。SvelteKit を使わない場合、`capture_pageview`、`capture_pageleave`、`afterNavigate` は要りません。

| Prop      | 型                        | 説明                                                                                                                                                                   |
| --------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apiKey`  | `string`                  | `client` を使わない場合は必須。PostHog のプロジェクトのトークン。                                                                                                      |
| `options` | `Partial<PostHogConfig>`  | PostHog の[設定](https://posthog.com/docs/libraries/js/config)。変えると新しい値が反映されます。中の関数だけを変えた場合は反映されません。                             |
| `client`  | `PostHog`                 | `apiKey` と `options` の代わりに渡す、自分で起動した `posthog-js` のクライアント。`posthog` からは使えないので、[`usePostHog`](#posthog-のイベント) を使ってください。 |
| `trigger` | `'idle' \| 'interaction'` | PostHog の読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。                                                      |

`posthog-js` の大きさは約 120 kB です。ブラウザはページの表示後に読み込むので、最初のスクリプトには含まれません。サーバーでは実行されません。

### PostHog のイベント

`posthog` には [`posthog-js`](https://posthog.com/docs/libraries/js/usage) のすべての関数があり、コンポーネントの外でも呼べます。PostHog の読み込みが終わるまでの呼び出しは、ページに `PostHogProvider` があれば読み込みを待ち、なければ捨てられます。

```svelte
<script>
  import { posthog } from 'svelte-third-parties/posthog';
</script>

<button onclick={() => posthog.capture('signup', { plan: 'pro' })}>登録する</button>
```

- 読み込みを待つ呼び出しは値を返しません。`posthog.get_distinct_id()` のように値を読むときは、イベントハンドラーの中でも、先に `posthog.__loaded` を確かめてください。
- 読み込みを待つイベントには、呼んだときの時刻とページのアドレスが入ります。ただし、ページビューのタイトルは、PostHog が起動したときに開いているページのものになります。
- PostHog は、起動したときに開いているページから訪問が始まったとみなします。その前に訪問者が別のページへ移ると、最初のアドレスに付いたキャンペーンの情報は失われます。`trigger="interaction"` では、最初にリンクをタップしただけでそうなることがあるので、キャンペーンを計測するときは `trigger` を付けないでください。
- `usePostHog()` は同じ関数を返します。プロバイダーに `client` を渡した場合は、そのクライアントを返します。コンポーネントの初期化中に呼んでください。
- この用途で `posthog-js` を直接インポートしないでください。最初のスクリプトに含まれてしまい、SvelteKit のサーバーでは関数が存在しないことがあります。

エラーを送るには、Svelte（5.3 以上）のエラー境界を使います。SvelteKit では、`src/hooks.client.js` の `handleError` でも送れます。

```svelte
<svelte:boundary onerror={(error) => posthog.captureException(error)}>
  <Checkout />

  {#snippet failed()}問題が起きました。{/snippet}
</svelte:boundary>
```

### 機能フラグ

次の関数は、`PostHogProvider` の中でフラグの値を追います。値は `current` で読みます。

```svelte
<script>
  import { useFeatureFlagEnabled } from 'svelte-third-parties/posthog';

  const newCheckout = useFeatureFlagEnabled('new-checkout', false);
</script>

{#if newCheckout.current}
  <NewCheckout />
{:else}
  <Checkout />
{/if}
```

| 関数                                         | `current`                                                                |
| -------------------------------------------- | ------------------------------------------------------------------------ |
| `useFeatureFlagEnabled(flag, defaultValue?)` | フラグがオンかどうか。                                                   |
| `useFeatureFlagVariantKey(flag)`             | バリアント。バリアントのないフラグでは `true` か `false`。               |
| `useFeatureFlagPayload(flag)`                | ペイロード。これだけを読んでも、実験でフラグを使ったとは数えられません。 |
| `useFeatureFlagResult(flag)`                 | `{ key, enabled, variant, payload }`                                     |
| `useActiveFeatureFlags()`                    | オンになっているすべてのフラグの名前。                                   |

- フラグが届くまでの間と、存在しないフラグでは、`current` は `undefined` か `defaultValue` です。`useActiveFeatureFlags` では空の配列です。
- フラグの名前が変わる場合は、`useFeatureFlagEnabled(() => flag)` のように関数を渡します。

`PostHogFeature` はフラグに応じて中身を表示し、訪問者が見たことと、最初のクリックを送ります。

```svelte
<script>
  import { PostHogFeature } from 'svelte-third-parties/posthog';
</script>

<PostHogFeature flag="banner" match="summer">
  {#snippet children(payload)}<p>{payload.text}</p>{/snippet}
  {#snippet fallback()}<p>ようこそ</p>{/snippet}
</PostHogFeature>
```

| Prop                        | 型                         | 説明                                                                                 |
| --------------------------- | -------------------------- | ------------------------------------------------------------------------------------ |
| `flag`                      | `string`                   | 必須。フラグの名前。                                                                 |
| `match`                     | `string \| boolean`        | このバリアントのときだけ中身を表示します。省略すると、`false` 以外の値で表示します。 |
| `children`                  | `Snippet<[payload]>`       | 中身。                                                                               |
| `fallback`                  | `Snippet`                  | 中身の代わりに表示するもの。フラグが届くまでの間も表示します。                       |
| `trackView`                 | `boolean`                  | 中身が画面に入ったときに `$feature_view` を送ります。既定値は `true`。               |
| `trackInteraction`          | `boolean`                  | 最初のクリックで `$feature_interaction` を送ります。既定値は `true`。                |
| `visibilityObserverOptions` | `IntersectionObserverInit` | 見たとみなす条件。既定では、中身の 1 割が画面に入ったとき。                          |

`class` などのほかの属性は、中身を囲む `<div>` に付きます。自分のマークアップで同じイベントを送るには、`captureFeatureView({ flag, posthog })` と `captureFeatureInteraction({ flag, posthog })` を使います。

#### サーバーの HTML にフラグを反映する

フラグが届くまで、訪問者には `fallback` か既定値の表示が見えます。これを避けるには、[サーバーでフラグを評価](https://posthog.com/docs/feature-flags/bootstrapping)して渡します。サーバーもその値で HTML を作ります。

```svelte
<PostHogProvider
  apiKey="phc_…"
  options={{
    // …
    bootstrap: { distinctID, featureFlags, featureFlagPayloads }
  }}
>
  {@render children()}
</PostHogProvider>
```

フラグを渡すと、PostHog は起動時に新しいフラグを取得しないことがあります。渡す値が古い可能性がある場合は、`onMount` で `posthog.reloadFeatureFlags()` を呼んでください。

### 訪問者が見たものを送る

`PostHogCaptureOnViewed` は、中身が初めて画面に入ったときに `$element_viewed` を送ります。

```svelte
<script>
  import { PostHogCaptureOnViewed } from 'svelte-third-parties/posthog';
</script>

<PostHogCaptureOnViewed name="prices" properties={{ page: 'home' }}>
  <Prices />
</PostHogCaptureOnViewed>
```

| Prop               | 型                         | 説明                                                                            |
| ------------------ | -------------------------- | ------------------------------------------------------------------------------- |
| `name`             | `string`                   | イベントの `element_name` に入る名前。                                          |
| `properties`       | `Record<string, any>`      | イベントに加えるプロパティ。                                                    |
| `trackAllChildren` | `boolean`                  | 子要素ごとにイベントを送り、位置を `child_index` に入れます。既定値は `false`。 |
| `observerOptions`  | `IntersectionObserverInit` | 見たとみなす条件。既定では、中身の 1 割が画面に入ったとき。                     |

ほかの属性は、中身を囲む `<div>` に付きます。

### PostHog の同意

訪問者が同意するまで何も保存せず、計測もしないようにするには、次の 2 つのオプションを両方指定します。1 つ目だけでは Cookie が設定されます。

```svelte
<PostHogProvider
  apiKey="phc_…"
  options={{
    // …
    opt_out_capturing_by_default: true,
    opt_out_persistence_by_default: true
  }}
>
  {@render children()}
</PostHogProvider>
```

そのうえで、訪問者の選択を伝えます。

```svelte
<script>
  import { posthog } from 'svelte-third-parties/posthog';

  function accept() {
    posthog.opt_in_capturing();
    // 今開いているページ
    posthog.capture('$pageview');
  }
</script>

<button onclick={accept}>アクセス解析を許可する</button>
<button onclick={() => posthog.opt_out_capturing()}>アクセス解析を拒否する</button>
```

- PostHog は選択を次の訪問でも覚えています。
- 同意の前のイベントは送られません。
- 同意のあとで計測を止めるには、`posthog.opt_out_capturing()` を呼びます。`PostHogProvider` を外しただけでは止まりません。
- 同意の前でも、PostHog は設定とフラグをサーバーから取得します。同意のあとにだけ通信するには、プロバイダーを `{#if}` の中に置きます。ページはプロバイダーの中ではなく、隣に置いてください。機能フラグ用のコンポーネントと関数はプロバイダーの中でしか動かないので、このときページでは使えません。

### 自分のドメインを通して PostHog を使う

コンテンツブロッカーは PostHog への通信を止めます。SvelteKit では、[`createProxy`](#自分のドメインを通すアクセス解析) を使うと自分のサイトを通ります。ただし、PostHog のパスを載せているブロックリストは、それでもイベントを止めます。[ほかの方法のプロキシ](https://posthog.com/docs/advanced/proxy)を使う場合は、`api_host` にそのアドレスを、`ui_host` に `https://us.posthog.com` か `https://eu.posthog.com` を指定してください。

### SvelteKit でのセッションの録画

サーバーでページを描画する場合は、[PostHog の案内](https://posthog.com/docs/session-replay/troubleshooting#ensure-assets-are-imported-from-the-base-url-in-svelte)に従って、SvelteKit の設定に `paths: { relative: false }` を加えてください。録画がページのスタイルや画像を絶対パスで見つけられるようになります。

### `@posthog/react` からの移行

`svelte-third-parties/posthog` からインポートします。`import posthog from 'posthog-js'` は `import { posthog } from 'svelte-third-parties/posthog'` に変えます。違いは次のとおりです。

| `@posthog/react`                                         | `svelte-third-parties/posthog`                                                                                      |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `const enabled = useFeatureFlagEnabled('a')`             | `const enabled = useFeatureFlagEnabled('a')` のあと、`enabled.current` で読みます。ほかのフラグ用の関数も同じです。 |
| `<PostHogFeature>{(payload) => …}</PostHogFeature>`      | `{#snippet children(payload)}…{/snippet}`                                                                           |
| `fallback={<p>…</p>}`                                    | `{#snippet fallback()}<p>…</p>{/snippet}`                                                                           |
| `PostHogErrorBoundary`、`setupReactErrorHandler`         | `<svelte:boundary>`。[PostHog のイベント](#posthog-のイベント)を見てください。                                      |
| `useThumbSurvey`                                         | ありません。回答は `posthog.capture('survey sent', …)` で送ります。                                                 |
| Next.js の `instrumentation-client` の `posthog.init(…)` | `PostHogProvider`                                                                                                   |

## Mixpanel

`MixpanelProvider` は [Mixpanel](https://mixpanel.com) を起動します。ページビュー、イベント、機能フラグ、セッションの録画に使えます。公式の `mixpanel-browser` の 2.85.0 以上を使うので、このパッケージと一緒にインストールしてください。

```sh
npm install mixpanel-browser
```

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import { afterNavigate } from '$app/navigation';
  import { mixpanel, MixpanelProvider } from 'svelte-third-parties/mixpanel';

  let { children } = $props();

  afterNavigate(() => {
    mixpanel.track_pageview();
  });
</script>

<MixpanelProvider token="YOUR_PROJECT_TOKEN">
  {@render children()}
</MixpanelProvider>
```

Mixpanel は遷移を自動で数えられますが、SvelteKit では新しいページが表示される前に数えるため、前のページのタイトルが送られます。そこで上の例では、`afterNavigate` でページビューを送っています。SvelteKit を使わない場合は、ルーターが新しいページを知らせるところで `mixpanel.track_pageview()` を呼びます。ルーターのないページでは、代わりに `config` で `track_pageview: true` を指定してください。

| Prop       | 型                        | 説明                                                                                                                                                                                                           |
| ---------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `token`    | `string`                  | `mixpanel` を使わない場合は必須。Mixpanel のプロジェクトのトークン。1 つのページでは、最初のトークンが使われ続けます。                                                                                         |
| `config`   | `Partial<Config>`         | Mixpanel の[設定](https://docs.mixpanel.com/docs/tracking-methods/sdks/javascript#library-configuration)。変えると新しい値が反映されます。中の関数だけを変えた場合は反映されません。                           |
| `mixpanel` | `Mixpanel`                | `token` と `config` の代わりに渡す、自分で起動した `mixpanel-browser` のインスタンス。このパッケージからインポートする `mixpanel` からは使えないので、[`useMixpanel`](#mixpanel-のイベント) を使ってください。 |
| `trigger`  | `'idle' \| 'interaction'` | Mixpanel の読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。                                                                                             |

- ブラウザは、ページの表示後に約 45 kB を読み込みます。録画用の部分は別に約 100 kB あり、セッションを録画するときだけ読み込みます。どちらも Mixpanel の CDN ではなく、自分のサイトから届きます。サーバーでは実行されません。
- EU のプロジェクトでは、`config` に `api_host: 'https://api-eu.mixpanel.com'` を指定します。インドのプロジェクトでは `'https://api-in.mixpanel.com'` です。指定しないと、データは Mixpanel に捨てられます。
- クリックなどのイベントを自動で送るには、`autocapture: { pageview: false }` を指定します。`autocapture: true` では、どのページも 2 回数えられます。

### Mixpanel のイベント

`mixpanel` には [`mixpanel-browser`](https://docs.mixpanel.com/docs/tracking-methods/sdks/javascript) のすべての関数があり、コンポーネントの外でも呼べます。Mixpanel の読み込みが終わるまでの呼び出しは、ページに `MixpanelProvider` があれば読み込みを待ち、なければ捨てられます。

```svelte
<script>
  import { mixpanel } from 'svelte-third-parties/mixpanel';
</script>

<button onclick={() => mixpanel.track('Sign up', { plan: 'pro' })}>登録する</button>
```

- 読み込みを待つイベントには、呼んだときの時刻とページのアドレスが入ります。ページビューには、そのときのタイトルも入ります。
- 読み込みを待つ呼び出しは値を返しません。`mixpanel.get_distinct_id()` は、読み込みが終わるまで `undefined` です。早く読みたい値は、`config` の `loaded` で受け取ってください。書き方は `loaded: (mixpanel) => (id = mixpanel.get_distinct_id())` です。
- Mixpanel は、起動したときに開いているページのアドレスからキャンペーンの情報を読みます。`trigger="interaction"` では、最初にリンクをタップしただけで失われることがあるので、キャンペーンを計測するときは `trigger` を付けないでください。
- `useMixpanel()` は同じ関数を返します。プロバイダーに `mixpanel` を渡した場合は、そのインスタンスを返します。コンポーネントの初期化中に呼んでください。
- この用途で `mixpanel-browser` を直接インポートしないでください。ブラウザがライブラリ全体を余分に読み込みます。そのインスタンスは起動していないので、関数を呼ぶとエラーになります。
- ブラウザで「Do Not Track」を有効にしている訪問者については、イベントを送りません。送るには `ignore_dnt: true` を指定します。`flags: true` のときは、フラグの問い合わせだけは送られます。それも止めるには、[同意を待つ設定](#mixpanel-の同意)にしてください。

### Mixpanel の機能フラグ

`config` に `flags: true` を指定すると使えます。フラグを読むときは、値がない場合に使う値も渡します。

```svelte
<script>
  import { mixpanel } from 'svelte-third-parties/mixpanel';

  const checkout = mixpanel.flags.get_variant_value('checkout', 'control');
</script>

{#await checkout then variant}
  {#if variant === 'new'}
    <NewCheckout />
  {:else}
    <Checkout />
  {/if}
{/await}
```

- `get_variant_value`、`is_enabled`、`get_variant`、`get_all_variants` は、Mixpanel の読み込みと応答を待ちます。読み込めないときや、コンテンツブロッカーに止められたときは、渡した値になります。`trigger` を付けた場合は、その条件が満たされるのも待ちます。
- 名前が `_sync` で終わる関数は、すぐに値を返します。フラグが届くまでは、渡した値です。
- 一度受け取った値は、あとから変わりません。`mixpanel.identify(…)` のあとは、もう一度読んでください。

### Mixpanel の同意

`consent_mode: 'require_consent'` を指定すると、訪問者が同意するまで何も保存せず、何も送りません。

```svelte
<MixpanelProvider token="YOUR_PROJECT_TOKEN" config={{ consent_mode: 'require_consent' }}>
  {@render children()}
</MixpanelProvider>
```

そのうえで、訪問者の選択を伝えます。

```svelte
<script>
  import { mixpanel } from 'svelte-third-parties/mixpanel';

  function accept() {
    mixpanel.opt_in_tracking();
    // 今開いているページ
    mixpanel.track_pageview();
  }
</script>

<button onclick={accept}>アクセス解析を許可する</button>
<button onclick={() => mixpanel.opt_out_tracking()}>アクセス解析を拒否する</button>
```

- Mixpanel は選択を次の訪問でも覚えています。
- 同意の前のイベントは送られません。
- このモードは Mixpanel の起動時に決まります。あとから `consent_mode` を変えても反映されません。
- 同意の前は、どのフラグも渡した値になり、読むたびに Mixpanel がコンソールにエラーを出します。`opt_in_tracking()` のあとで、もう一度読んでください。
- 同意のあとで計測を止めるには、`mixpanel.opt_out_tracking()` を呼びます。`MixpanelProvider` を外しただけでは止まりません。
- `opt_out_tracking_by_default: true` でもイベントは送りませんが、Cookie は設定されます。`flags: true` のときは、フラグの問い合わせも送られます。

### Mixpanel のセッションの録画

録画する訪問の割合を、`config` の `record_sessions_percent` で指定します。`mixpanel.start_session_recording()` と `mixpanel.stop_session_recording()` で、録画を始めたり止めたりすることもできます。録画に含めない文字の指定など、ほかの設定は [Mixpanel の説明](https://docs.mixpanel.com/docs/session-replay/session-replay-web)を見てください。

### 自分のドメインを通して Mixpanel を使う

コンテンツブロッカーは Mixpanel への通信を止めます。SvelteKit では、[`createProxy`](#自分のドメインを通すアクセス解析) を使うと自分のサイトを通せます。

```js
// src/hooks.server.js
import { createProxy } from 'svelte-third-parties/proxy';

export const handle = createProxy({
  mixpanel: { path: '/heron', api_host: 'https://api.mixpanel.com' }
});
```

コンポーネントには、このパスと、その下で使う名前を渡します。

```svelte
<MixpanelProvider
  token="YOUR_PROJECT_TOKEN"
  config={{
    api_host: '/heron',
    api_routes: {
      track: 'events',
      engage: 'engage',
      groups: 'groups',
      record: 'record',
      flags: 'flags',
      settings: 'settings'
    }
  }}
>
  {@render children()}
</MixpanelProvider>
```

- EU のプロジェクトでは、プロキシの `api_host` を `https://api-eu.mixpanel.com` にします。インドのプロジェクトでは `https://api-in.mixpanel.com` です。
- Mixpanel のパス `/track/` は、どのドメインでもブロックリストの対象です。そのため、プロキシは `events` を代わりに受け付けます。`api_routes` は Mixpanel の一覧を丸ごと置き換えるので、6 つの名前をすべて残してください。
- `[...path]` のように全アドレスを受けるページがあり、そのページが `trailingSlash: 'always'` を使っている場合は、`'events/'` のように、どの名前にも末尾のスラッシュを付けます。付けないと、SvelteKit がすべての通信をリダイレクトします。

[ほかの種類のプロキシ](https://docs.mixpanel.com/docs/tracking-methods/sdks/javascript#tracking-via-proxy)を使う場合は、`api_host` にそのアドレスを指定し、`track` をそのプロキシが受け付ける名前に変えてください。ファイルは自分のサイトから届くので、`lib_base_path` は要りません。

### `mixpanel-browser` と React 用ライブラリからの移行

| 移行前                                                     | `svelte-third-parties/mixpanel`                                                                     |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `mixpanel.init('TOKEN', { … })`                            | `<MixpanelProvider token="TOKEN" config={{ … }}>`                                                   |
| `import mixpanel from 'mixpanel-browser'`                  | `import { mixpanel } from 'svelte-third-parties/mixpanel'`。使っているすべてのファイルで変えます。  |
| `track_pageview: true` か `'full-url'`                     | 上の例のように、`afterNavigate` の中で `mixpanel.track_pageview()`                                  |
| `react-mixpanel-browser` の `useMixpanel()`                | `useMixpanel()`。`undefined` にはなりません。                                                       |
| プロバイダーの `name`、または `mixpanel.init(…, 'second')` | 2 つ目のプロジェクトは `mixpanel-browser` で自分で起動し、`init` が返す値を `mixpanel` に渡します。 |

## 自分のドメインを通すアクセス解析

コンテンツブロッカーは、アクセス解析サービスのドメインへの通信を止めます。SvelteKit では、`createProxy` を使うと Plausible、Umami、PostHog、Mixpanel、Matomo、[Google のタグ](#自分のドメインを通して-google-のタグを使う)の通信が自分のサイトを通ります。ブラウザが送る Cookie のうち渡すのは、Google のタグのものだけで、相手も Google だけです。ブラウザが送る認証情報のうち渡すのは、Mixpanel のプロジェクトトークンだけです。サーバーで動くため、`adapter-static` では使えません。

```js
// src/hooks.server.js
import { createProxy } from 'svelte-third-parties/proxy';

export const handle = createProxy({
  plausible: {
    src: 'https://plausible.io/js/pa-XXXXX.js',
    scriptPath: '/tide/script.js',
    apiPath: '/tide/event'
  },
  umami: { path: '/fern' },
  posthog: { path: '/harbor', api_host: 'https://eu.i.posthog.com' },
  mixpanel: { path: '/heron', api_host: 'https://api.mixpanel.com' }
});
```

使わないサービスは省いてください。コンポーネントには、このパスを渡します。

```svelte
<PlausibleProvider src="/tide/script.js" init={{ endpoint: '/tide/event' }} />
<UmamiAnalytics websiteId="…" src="/fern/script.js" hostUrl="/fern" />
<PostHogProvider apiKey="phc_…" options={{ api_host: '/harbor', ui_host: 'https://eu.posthog.com' }}>
  {@render children()}
</PostHogProvider>
```

`MixpanelProvider` には、パスのほかに [`api_routes`](#自分のドメインを通して-mixpanel-を使う) も渡します。`MatomoAnalytics` には、[ファイルの名前](#自分のドメインを通して-matomo-を使う)も渡します。

パスの名前は自分で決めてください。`/plausible`、`/umami`、`/ingest` のような名前は、ブロックリストに載っています。

| オプション             | 型       | 説明                                                                                                         |
| ---------------------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| `plausible.src`        | `string` | 必須。サイトの設定に表示されるスクリプトの URL です。イベントも同じホストに送ります。                        |
| `plausible.scriptPath` | `string` | 自分のサイトでのスクリプトのパス。既定値は `/js/script.js`。                                                 |
| `plausible.apiPath`    | `string` | 自分のサイトでイベントを受け取るパス。既定値は `/api/event`。                                                |
| `umami.path`           | `string` | 必須。スクリプトは `<path>/script.js` に置かれ、イベントは `<path>/api/send` に送られます。                  |
| `umami.src`            | `string` | 自分で運用している Umami のスクリプトの URL。既定値は Umami Cloud のものです。                               |
| `posthog.path`         | `string` | 必須。このパスより下への通信は、すべて PostHog に送ります。                                                  |
| `posthog.api_host`     | `string` | 必須。プロキシを使わないときの `api_host` です。自分で運用している PostHog のアドレスも指定できます。        |
| `mixpanel.path`        | `string` | 必須。このパスより下に届く Mixpanel の通信を、Mixpanel に送ります。                                          |
| `mixpanel.api_host`    | `string` | 必須。プロジェクトの地域のホストです。EU なら `https://api-eu.mixpanel.com` です。                           |
| `matomo.path`          | `string` | 必須。スクリプトは `<path>/script.js` に置かれ、計測は `<path>/send` に送られます。                          |
| `matomo.url`           | `string` | 必須。Matomo のアドレスです。                                                                                |
| `matomo.token_auth`    | `string` | Matomo が[訪問者の IP アドレスをプロキシから受け取る](#自分のドメインを通して-matomo-を使う)ためのトークン。 |
| `google.path`          | `string` | 必須。このパスより下への通信は、すべて Google に送ります。                                                   |
| `google.id`            | `string` | 必須。`G-XYZ` や `GTM-XYZ` のような、タグかコンテナの ID です。                                              |

ほかに `handle` フックがある場合は、プロキシを先に置きます。

```js
import { sequence } from '@sveltejs/kit/hooks';

export const handle = sequence(createProxy({ umami: { path: '/fern' } }), yourHandle);
```

- このようなパスなら、EasyList、EasyPrivacy、uBlock Origin のプライバシー用リストは Plausible、Umami、Matomo を止めません。Mixpanel も、`api_routes` で名前を変えていれば止まりません。PostHog のイベントは止められます。送信先のパス `/i/v0/e/` が、どのドメインでも対象になっているためです。PostHog でプロキシが役立つのは、ドメインで判断するブロッカーに対してだけです。
- 3.1 より前のセルフホスト版などの古い Plausible のスクリプトは、`init` を読まず、イベントを自分のサイトの `/api/event` に送ります。`apiPath` を変える場合は、`scriptProps={{ 'data-domain': 'example.com', 'data-api': '/tide/event' }}` のように、パスを属性でも渡してください。
- Plausible、PostHog、Mixpanel、Matomo、Google のイベントが 403 になるときは、SvelteKit が別のサイトからの通信とみなしています。Node 用のアダプターでは、[`ORIGIN`](https://svelte.dev/docs/kit/adapter-node#Environment-variables) にサイトのアドレスを設定してください。
- 各サービスは、IP アドレスで訪問者を見分けたり、地域を調べたりします。Plausible は、サーバーから届いたイベントを捨てます。プロキシは、SvelteKit が訪問者のものとして示すアドレスを渡します。それが内部ネットワークのアドレスなら、`X-Forwarded-For` のアドレスを使います。ただし、自分で運用している Plausible が Cloudflare の後ろにある場合、Plausible に届くのはサイトのサーバーのアドレスです。CDN の後ろで Node 用のアダプターを使う場合は、[`ADDRESS_HEADER`](https://svelte.dev/docs/kit/adapter-node#Environment-variables) を設定してください。
- Node 用のアダプターは、512 KB を超える通信を断ります。PostHog、Mixpanel、Matomo の録画は、これを超えることがあります。録画を使う場合は [`BODY_SIZE_LIMIT`](https://svelte.dev/docs/kit/adapter-node#Environment-variables) を上げてください。
- Mixpanel はプロジェクトトークンを、パスワードのないユーザーとして `Authorization` で送ります。機能フラグ、録画、設定の通信では、プロキシはこの形のヘッダーを渡します。API キーをユーザー名にするなど、サイト自身のログインも空のパスワードを使う場合、プロキシはトークンと区別できません。
- SvelteKit の設定で `paths.base` を使っている場合は、ここでもコンポーネントでも、すべてのパスの先頭に付けてください。
- 通信量は、自分のホスティングの分として数えられます。サービスが応答しないとき、ブラウザには 502 が返り、理由はサーバーのログに残ります。
- 訪問者の同意が必要な場合は、プロキシを使っても同じように必要です。

### 自分のドメインを通して Google のタグを使う

Google アナリティクス、Google タグマネージャー、Google 広告では、`createProxy` は [Google tag gateway](https://developers.google.com/tag-platform/tag-manager/gateway/setup-guide?setup=manual) を使います。スクリプトも計測も自分のサイトを通ります。

```js
// src/hooks.server.js
import { createProxy } from 'svelte-third-parties/proxy';

export const handle = createProxy({ google: { path: '/lighthouse', id: 'G-XYZ' } });
```

```svelte
<GoogleAnalytics gaId="G-XYZ" gaScriptUrl="/lighthouse/" />
```

Google タグマネージャーでは、`id` にコンテナの ID を指定し、`gtmId` は省きます。

```svelte
<GoogleTagManager gtmScriptUrl="/lighthouse/" />
```

スクリプトのアドレスには、末尾の `/` が必要です。プロキシの動作を確かめるには、自分のサイトの `/lighthouse/healthy` を開きます。`ok` と表示されれば動いています。訪問者の国が Google に伝わっているかは、`/lighthouse/?validate_geo=healthy` で分かります。伝わっていれば `ok`、そうでなければエラーになります。

- 役に立つのは、DNS のブロッカーのようにドメインで判断するものに対してです。uBlock Origin が使う EasyPrivacy は、Google アナリティクスの計測のほとんどを引き続き止めます。計測のアドレスの形が、どのドメインでも対象になっているためです。
- スクリプトは、パスの名前が 7 文字以上なら、EasyPrivacy にも、上に挙げたほかのリストにも止められません。`gtmId` を渡すとアドレスに ID が付き、どのパスでも止められます。
- サイトで使っていないパスを選んでください。Google 広告など、Google が一緒に読み込むほかのタグも同じパスを通ります。ページにタグやコンテナがもう 1 つある場合は、別のパスの `createProxy` を `sequence` に加えます。
- 一部の通信は Google に直接届きます。Google 広告では、計測のほとんどが直接届きます。Content Security Policy では [Google の許可](#描画と-content-security-policy)を残し、`script-src`、`connect-src`、`img-src` に `'self'` を加えてください。`script-src` に `'self'` があると、このパスからは自分のものに限らず、Google のどのタグやコンテナも読み込めます。
- `defaultConsent` に `region` を指定する場合、Google は訪問者のいる場所を知る必要があります。Vercel と Cloudflare では、プロキシが国と地域を伝えます。Cloudflare で地域も伝えるには、Managed Transforms の「Add visitor location headers」を有効にしてください。ほかのホスティングでは、スクリプトが Google に直接尋ねます。ブロッカーがそれを止めると、特定の地域だけを拒否にした設定が、すべての訪問者に適用されます。
- Node 用のアダプターはスクリプトを圧縮しないため、約 170 KB が約 480 KB になります。前に置くサーバーで圧縮してください。
- サイトの前に Cloudflare がある場合は、[Google の画面から gateway を設定](https://support.google.com/google-ads/answer/16061406)でき、自分のサーバーを使わずに済みます。

## スクリプトの読み込みを遅らせる

`GoogleAnalytics`、`GoogleTagManager`、`MetaPixel`、`TikTokPixel`、`PlausibleProvider`、`UmamiAnalytics`、`FathomAnalytics`、`MatomoAnalytics`、`MatomoTagManager`、`MicrosoftClarity`、`CloudflareWebAnalytics`、`PostHogProvider`、`MixpanelProvider`、[`Adsense`](#google-adsense)、[`Script`](#そのほかのスクリプト)、[非表示型の `ReCAPTCHA`](#チェック欄を出さない場合)、[`GoogleReCaptchaProvider`](#点数で判定する場合)、[非表示型の `HCaptcha`](#hcaptcha-のチェック欄を出さない場合)、[ウィジェットを出さない `Turnstile`](#turnstile-のウィジェットを出さない場合) は、ハイドレーション中にスクリプトを読み込みます。ページの表示を優先したいときは `trigger` を指定します。

```svelte
<GoogleAnalytics gaId="G-XYZ" trigger="idle" />
```

| 値            | スクリプトを読み込むとき                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `idle`        | ページの読み込みが終わり、ブラウザの手が空いたとき。`requestIdleCallback` がないブラウザでは、ページの読み込みの直後。 |
| `interaction` | 訪問者が初めてポインターを動かすか、タップ、スクロール、キー入力をしたとき。                                           |

コマンドは、コンポーネントが最初に表示されるときに、その時点の prop で送られます。そのあとに送ったイベントは、スクリプトの読み込みを待ちます。読み込みの前に離れた訪問者は計測されません。`interaction` では、ページを見ただけの訪問者もこれに含まれます。

ページにある Meta ピクセルは、すべて 1 つのスクリプトを共有します。`trigger` が異なる場合は、最初に条件を満たしたものに合わせて、すべてのピクセルが動き出します。

## 同意モード

[同意モード](https://developers.google.com/tag-platform/security/guides/consent)は、訪問者が何に同意したかを Google のタグに伝える仕組みです。訪問者が選ぶ前の状態を `defaultConsent` に渡すと、ほかのコマンドや、先に送っておいたイベントよりも前に送られます。訪問者が選んだら `updateConsent` を呼びます。

```svelte
<script>
  import { GoogleAnalytics, updateConsent } from 'svelte-third-parties/google';

  // タグが動き出す前に実行されるので、最初のページビューから保存済みの選択に従う
  $effect.pre(() => {
    if (localStorage.getItem('analytics') === 'granted') updateConsent({ analytics_storage: 'granted' });
  });

  function accept() {
    localStorage.setItem('analytics', 'granted');
    updateConsent({ analytics_storage: 'granted' });
  }
</script>

<GoogleAnalytics
  gaId="G-XYZ"
  defaultConsent={{
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied'
  }}
/>

<button onclick={accept}>アクセス解析を許可する</button>
```

`GoogleTagManager` にも同じ prop があります。両方のコンポーネントを表示する場合は、先に置いたほうに渡してください。既定値は、両方のコマンドより前に送る必要があるためです。`dataLayerName` が異なる場合は、両方に渡します。

- Google は訪問者の選択を保存しません。例のように、アプリ側で保存してください。
- 地域ごとに既定値を変えるには、`[{ analytics_storage: 'denied', region: ['NO', 'DE'] }, { analytics_storage: 'granted' }]` のような配列を渡します。
- 同意バナーがあとから読み込まれる場合は、タグが待つ時間をミリ秒で `wait_for_update` に指定します。
- 同意が拒否されていても、タグは読み込まれ、Cookie を使わない通信を行います。同意の前に何も読み込まないようにするには、コンポーネントを `{#if}` の中に置きます。
- Microsoft Clarity も `updateConsent` に従います。`defaultConsent` には従いません。[Clarity の同意](#clarity-の同意)を参照してください。

## ピクセルの同意

`MetaPixel` と `TikTokPixel` は、Google の同意モードを使いません。`defaultConsent="denied"` を指定すると、最初のページビューを含むすべてのイベントが、訪問者が同意するまで送られずに待ちます。訪問者が選んだら、`updateMetaConsent` または `updateTikTokConsent` に `granted` か `denied` を渡します。

```svelte
<script>
  import { MetaPixel, updateMetaConsent } from 'svelte-third-parties/meta';

  // ピクセルが動き出す前に実行されるので、最初のページビューから保存済みの選択に従う
  $effect.pre(() => {
    const saved = localStorage.getItem('ads');
    if (saved) updateMetaConsent(saved);
  });

  function choose(state) {
    localStorage.setItem('ads', state);
    updateMetaConsent(state);
  }
</script>

<MetaPixel pixelId="1234567890" defaultConsent="denied" />

<button onclick={() => choose('granted')}>広告を許可する</button>
<button onclick={() => choose('denied')}>広告を拒否する</button>
```

- 同意の状態は、ページにある同じサービスのピクセルすべてに適用されます。
- 訪問者がいったん拒否してから同意した場合、その間のイベントを、Meta ピクセルは同意のあとに送り、TikTok ピクセルは破棄します。
- 同意が拒否されていてもスクリプトは読み込まれ、Cookie が設定されることがあります。TikTok は `tiktok.com` の Cookie を設定します。同意の前に何も読み込まないようにするには、コンポーネントを `{#if}` の中に置きます。

## Google AdSense

`Adsense` は [Google AdSense](https://adsense.google.com) の広告ユニットを表示し、そのスクリプトも読み込みます。AdSense で広告ユニットを作り、発行されたコードの `data-ad-client` と `data-ad-slot` の値を渡してください。

```svelte
<script>
  import { Adsense } from 'svelte-third-parties/google-adsense';
</script>

<Adsense client="ca-pub-XXXXXXXXXXXXXXXX" adSlot="1234567890" responsive="true" style="min-height: 280px" />
```

| Prop         | 型                             | 説明                                                                                                                          |
| ------------ | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `client`     | `string`                       | 必須。`ca-pub-` で始まるパブリッシャー ID。                                                                                   |
| `adSlot`     | `string`                       | 必須。広告ユニットの ID。                                                                                                     |
| `format`     | `string`                       | `auto`、`fluid`、または `rectangle, horizontal` のような形の指定。サイズを固定した広告では `""` を渡します。既定値は `auto`。 |
| `layout`     | `string`                       | `in-article` など。                                                                                                           |
| `layoutKey`  | `string`                       | インフィード広告のキー。                                                                                                      |
| `responsive` | `boolean \| 'true' \| 'false'` | `true` にすると、スマートフォンで広告が画面の幅いっぱいに広がります。Google はこちらを勧めています。既定値は `'false'`。      |
| `adTest`     | `string`                       | `data-adtest` 属性。                                                                                                          |
| `fallback`   | `Snippet`                      | 表示できる広告がないときと、スクリプトがブロックされたときに、広告の代わりに表示する内容。                                    |
| `onError`    | `(error: Error) => void`       | コンテンツブロッカーなどで広告をリクエストできないときに呼ばれます。表示できる広告がないだけのときは呼ばれません。            |
| `trigger`    | `'idle' \| 'interaction'`      | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。           |
| `nonce`      | `string`                       | script 要素に付ける CSP の nonce。                                                                                            |

そのほかの HTML 属性は、広告の `<ins>` 要素に渡されます。サイズを固定した広告では、`style` でサイズを指定します。

```svelte
<Adsense
  client="ca-pub-XXXXXXXXXXXXXXXX"
  adSlot="1234567890"
  format=""
  style="display: inline-block; width: 300px; height: 250px"
/>
```

- 広告は、Google の審査を通ったサイトにだけ表示されます。[サイトの接続](https://support.google.com/adsense/answer/7584263)では、`src/app.html` に `<meta name="google-adsense-account" content="ca-pub-XXXXXXXXXXXXXXXX" />` を書くか、`ads.txt` を使ってください。コンポーネントは、ブラウザの中でだけスクリプトを追加するためです。`src/app.html` に AdSense のスクリプトがすでにあれば、コンポーネントはそれを使います。
- 広告は、コンポーネントに幅ができたときに 1 回だけリクエストされます。スマートフォンで CSS によって隠している広告は、そこではリクエストされません。
- prop が変わっても、新しい広告はリクエストされません。レイアウトに置いた広告や、内容だけが変わるページの広告は、`$app/state` の `page` を使って `{#key page.url.pathname}` で囲むと、アドレスが変わるたびに新しくなります。訪問者の操作なしに広告を更新することは、[Google のポリシー](https://support.google.com/adsense/answer/1346295)で禁止されています。
- 広告が表示されたときにページの内容が動かないように、`min-height` で高さを確保してください。Google は、広告の `style` にサイズを書き込み、高さを固定した外側の要素には `height: auto` を書き込みます。あとから `style` を変えると、書き込まれたサイズが消えます。
- `fallback` を渡さない場合、広告がないときは確保した場所が空いたままになります。空の `{#snippet fallback()}{/snippet}` を渡すと場所が詰まり、下の内容が上に動きます。AdSense の設定で、空いた広告枠を Google に任せている場合、Google はその枠に `unfill-optimized` という印を付けます。このとき `fallback` は表示されません。
- 自分で書いた広告ユニットは、ページにあるものをすべて置き換えてください。Google は、まだ空いている最初の `<ins class="adsbygoogle">` に広告を入れるので、コンポーネントではなくそちらに入ることがあります。

### 広告の同意

欧州経済領域、英国、スイスでパーソナライズ広告を出すには、[Google の認定を受けた同意ツール](https://support.google.com/adsense/answer/13554116)が必要です。AdSense にも用意されていて、「プライバシーとメッセージ」で有効にできます。このパッケージには、この同意のための関数はありません。訪問者が同意するまで何も読み込まないようにするには、`Adsense` と、[自動広告](#自動広告)のための `Script` を `{#if}` の中に置いてください。

### 自動広告

自動広告を使うには、AdSense で有効にし、ルートレイアウトの [`Script`](#そのほかのスクリプト) でスクリプトを読み込みます。`Adsense` も同じスクリプトを使います。

```svelte
<Script
  src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
  crossorigin="anonymous"
/>
```

### `@ctrl/react-adsense` からの移行

`Adsense` の props は、次の点を除いて同じです。`react-adsense` の `Adsense.Google` から移行するときも同じです。

| React                        | Svelte                                                                  |
| ---------------------------- | ----------------------------------------------------------------------- |
| `slot`                       | `adSlot`。Svelte では、コンポーネントの `slot` が別の意味を持つためです |
| `className`                  | `class`                                                                 |
| `style={{ minHeight: 280 }}` | `style="min-height: 280px"`                                             |
| `pageLevelAds`               | ありません。[自動広告](#自動広告)を見てください                         |
| 現在のルートを渡した `key`   | コンポーネントを囲む `{#key page.url.pathname}`                         |

## YouTube の埋め込み

`YouTubeEmbed` はサムネイルを表示し、クリックされるとプレーヤーを読み込みます。サムネイルと動画へのリンクはサーバーで描画されるので、JavaScript が動く前から表示されます。YouTube により鮮明なサムネイルがあれば、あとから差し替わります。iPhone と iPad の Safari では、タップの前にプレーヤーが必要なため、コンポーネントと一緒に読み込みます。

動画は、YouTube の[プライバシー強化モード](https://support.google.com/youtube/answer/171780)である `www.youtube-nocookie.com` から再生されます。Safari、モバイル、`js-api` を指定した場合は、プレーヤー API のスクリプトを `www.youtube.com` から読み込みます。内部で使っている [`lite-youtube-embed`](https://github.com/paulirish/lite-youtube-embed) はアプリに同梱され、このコンポーネントを使うページでだけ読み込まれます。

```svelte
<script>
  import { YouTubeEmbed } from 'svelte-third-parties/google';
</script>

<YouTubeEmbed videoid="ogfYd705cRs" height={400} params="controls=0" />
```

| Prop        | 型                    | 説明                                                                                                                       |
| ----------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `videoid`   | `string`              | 必須。YouTube の動画 ID。                                                                                                  |
| `width`     | `number \| string`    | 数値はピクセル、`100%` などの文字列はそのまま使われます。指定しない場合は、720px を上限に親要素の幅いっぱいに広がります。  |
| `height`    | `number \| string`    | 数値はピクセル、文字列はそのまま使われます。指定しない場合は、16:9 の比率になります。                                      |
| `playlabel` | `string`              | 再生ボタンのラベル。画面には表示されず、読み上げに使われます。                                                             |
| `title`     | `string`              | サムネイルの上に表示する文字。                                                                                             |
| `params`    | `string`              | [プレーヤーのパラメーター](https://developers.google.com/youtube/player_parameters#Parameters)。クエリ文字列で指定します。 |
| `style`     | `string`              | 動画の要素のスタイル。`background-image` を指定すると、サムネイルを差し替えられます。                                      |
| `js-api`    | `boolean`             | 要素の `getYTPlayer()` でプレーヤーを取得できるようにします。使い方は下で説明します。                                      |
| `events`    | `YouTubePlayerEvents` | プレーヤーのイベントのハンドラー。使い方は下で説明します。指定すると `js-api` も有効になります。                           |

そのほかの HTML 属性は `<lite-youtube>` 要素に渡されます。

ショート動画のような縦長の動画では、`style="aspect-ratio: 9 / 16"` を指定します。

`js-api` を指定すると、[IFrame Player API](https://developers.google.com/youtube/iframe_api_reference) で動画を操作できます。訪問者がまだ再生していない場合、`getYTPlayer()` は動画の再生を始めます。

```js
const player = await document.querySelector('lite-youtube').getYTPlayer();
player.seekTo(15);
```

プレーヤーの動きに応じて処理するには `events` を渡します。イベントの名前と値は [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference#Events) と同じで、`event.target` がプレーヤーです。

```svelte
<script>
  import { YouTubeEmbed } from 'svelte-third-parties/google';

  let finished = $state(false);
</script>

<YouTubeEmbed
  videoid="ogfYd705cRs"
  events={{
    onStateChange: ({ data }) => {
      if (data === 0) finished = true;
    }
  }}
/>

{#if finished}<a href="/next">次のレッスンへ</a>{/if}
```

- `onReady` は、訪問者が再生を始めたあとに実行されます。iPhone と iPad の Safari では、タップの前に実行されます。
- ハンドラーは、再生中でも別のものに差し替えられます。`events` 自体を追加したり外したりすると、`js-api` を指定していない限り、サムネイルの表示に戻ります。
- `event.target` に型を付けるには、`@types/youtube` をインストールし、`(event: YT.OnStateChangeEvent) => …` のように引数の型を書きます。
- コンテンツブロッカーがプレーヤー API のスクリプトを止めた場合も、動画は再生されます。ただし、イベントと `getYTPlayer()` は使えません。

## Vimeo の埋め込み

`VimeoEmbed` は動画のサムネイルを表示し、クリックされるとプレーヤーを読み込みます。サーバーは動画へのリンクを描画します。サムネイルとタイトルは、そのあとブラウザが `vimeo.com` から取得します。

```svelte
<script>
  import { VimeoEmbed } from 'svelte-third-parties/vimeo';
</script>

<VimeoEmbed videoid="22439234" params="loop=1" />
```

| Prop        | 型                  | 説明                                                                                                                                    |
| ----------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `videoid`   | `string \| number`  | 必須。Vimeo の動画 ID。                                                                                                                 |
| `params`    | `string`            | [プレーヤーのパラメーター](https://help.vimeo.com/hc/en-us/articles/12426260232977-About-Player-Parameters)。クエリ文字列で指定します。 |
| `poster`    | `string`            | サムネイルの代わりに表示する画像の URL。指定すると、プレーヤーを読み込むまでブラウザは `vimeo.com` に接続しません。                     |
| `playlabel` | `string`            | 再生ボタンの読み上げ用の名前。デフォルトは `Play`。                                                                                     |
| `title`     | `string`            | iframe のタイトル。デフォルトは動画のタイトル。                                                                                         |
| `width`     | `number \| string`  | 数値はピクセル、`100%` などの文字列はそのまま使われます。指定しない場合は、親要素の幅いっぱいに広がります。                             |
| `height`    | `number \| string`  | 数値はピクセル、文字列はそのまま使われます。指定しない場合は、16:9 の比率になります。                                                   |
| `style`     | `string`            | 動画の要素のスタイル。縦長の動画では `aspect-ratio: 9 / 16` を指定します。                                                              |
| `events`    | `VimeoPlayerEvents` | プレーヤーのイベントのハンドラー。使い方は下で説明します。                                                                              |

そのほかの HTML 属性は、動画を囲む要素に渡されます。

- プレーヤーは [`dnt=1`](https://help.vimeo.com/hc/en-us/articles/26080940921361-Vimeo-Player-Cookies) を付けて読み込むので、設定されるのは Vimeo が必須とする Cookie だけです。その代わり、再生は Vimeo のアナリティクスに記録されません。記録するには `params="dnt=0"` を指定します。
- 限定公開の動画には、リンクに含まれるハッシュが必要です。`https://vimeo.com/123456789/abcdef1234` なら、`videoid="123456789"` と `params="h=abcdef1234"` を指定します。
- iPhone と iPad では、ページから再生を始めた動画は消音になることがよくあります。そのため、動画が画面に近づいたときにプレーヤーを読み込み、サムネイルと置き換えます。訪問者はプレーヤーを直接タップします。置き換わる前にタップした場合や、Mac の Safari でクリックした場合は、音が出ない状態で始まることがあります。そのときは、プレーヤーに消音を解除するボタンが表示されます。

サムネイルもサーバーで描画するには、`load` 関数で取得して `poster` に渡します。

```js
// src/routes/+page.server.js
export async function load({ fetch }) {
  const response = await fetch('https://vimeo.com/api/oembed.json?url=https://vimeo.com/22439234&width=1280');
  const { thumbnail_url } = await response.json();
  return { poster: thumbnail_url };
}
```

プレーヤーの動きに応じて処理するには `events` を渡します。イベントの名前と値は [Vimeo Player SDK](https://github.com/vimeo/player.js#events) と同じで、2 つ目の引数がプレーヤーです。`getPlayer()` でもプレーヤーを取得でき、自分で用意したボタンなどから使えます。訪問者がまだ再生していない場合、`getPlayer()` は動画の再生を始めます。

```svelte
<script>
  import { VimeoEmbed } from 'svelte-third-parties/vimeo';

  let embed;
  let finished = $state(false);

  async function skipIntro() {
    const player = await embed.getPlayer();
    await player.setCurrentTime(15);
  }
</script>

<VimeoEmbed bind:this={embed} videoid="22439234" events={{ ended: () => (finished = true) }} />

<button onclick={skipIntro}>イントロを飛ばす</button>
{#if finished}<a href="/next">次のレッスンへ</a>{/if}
```

- SDK は `player.vimeo.com` から読み込まれます。読み込むのは `events` か `getPlayer()` を使ったときだけです。プレーヤーに型を付けるには `@vimeo/player` をインストールします。
- コンテンツブロッカーが SDK を止めた場合も、動画は再生されます。ただし、イベントは届かず、`getPlayer()` は失敗します。

## X の投稿

`Tweet` は [X](https://x.com)（旧 Twitter）の投稿を表示します。サーバーは投稿へのリンクを描画します。X のスクリプトと投稿は、画面に近づいたときに読み込まれます。

```svelte
<script>
  import { Tweet } from 'svelte-third-parties/x';
</script>

<Tweet id="20" theme="dark" />
```

| Prop           | 型                              | 説明                                                                                                     |
| -------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `id`           | `string`                        | 必須。投稿の URL の末尾にある数字。数値では桁が足りないので、文字列で書きます。                          |
| `theme`        | `'light' \| 'dark'`             | 既定値は `light`。                                                                                       |
| `conversation` | `'none'`                        | 返信先の投稿を表示しません。                                                                             |
| `cards`        | `'hidden'`                      | 写真、動画、リンクのプレビューを表示しません。                                                           |
| `align`        | `'left' \| 'center' \| 'right'` | 親要素の中での位置。                                                                                     |
| `width`        | `number`                        | 最大の幅。250 から 550 までのピクセル数。                                                                |
| `lang`         | `string`                        | 投稿のまわりの文に使う[言語コード](https://docs.x.com/x-for-websites/supported-languages)。              |
| `dnt`          | `boolean`                       | 閲覧をおすすめや広告の個人向け表示に使わないよう、X に求めます。既定値は `true`。                        |
| `fallback`     | `Snippet`                       | リンクの代わりに表示する内容。                                                                           |
| `onLoad`       | `() => void`                    | 投稿が表示されたときに呼ばれます。                                                                       |
| `onError`      | `(error: Error) => void`        | コンテンツブロッカーなどで読み込みに失敗したときと、投稿が存在しないか公開されていないときに呼ばれます。 |
| `nonce`        | `string`                        | script 要素に付ける nonce。                                                                              |

そのほかの HTML 属性は、投稿を囲む要素に渡されます。

- 投稿を表示できないときは、リンクが残ります。検索エンジンのためなどで投稿の文をページに残すには、`fallback` に引用してください。`twitter-tweet` クラスは付けないでください。X がそのクラスの要素をすべて置き換えるためです。
- コンポーネントは、短い投稿の高さにあたる 225 ピクセルを確保します。長い投稿では、`style="min-height: 465px"` のように、ページで表示される高さを指定してください。
- `id`、`fallback`、`onError` は `react-tweet` と同じです。`react-tweet` は X のデータから投稿を自分で描画しますが、このコンポーネントは公式の埋め込みを表示します。`components`、`apiUrl`、`fetchOptions` はありません。

## Instagram の投稿

`InstagramEmbed` は [Instagram](https://www.instagram.com) の公開されている投稿、リール、プロフィールを表示します。サーバーはそのページへのリンクを描画します。投稿は、画面に近づいたときに読み込まれます。Instagram のスクリプトは使いません。

```svelte
<script>
  import { InstagramEmbed } from 'svelte-third-parties/instagram';
</script>

<InstagramEmbed url="https://www.instagram.com/p/C3Sk6d2MTjI/" captioned />
```

| Prop        | 型                       | 説明                                                                                                              |
| ----------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `url`       | `string`                 | 必須。投稿、リール、プロフィールのアドレス。ブラウザからコピーした、`https://` で始まるものを書きます。           |
| `captioned` | `boolean`                | 投稿の文も表示します。                                                                                            |
| `width`     | `number \| string`       | 数値はピクセル、`100%` などの文字列はそのまま使われます。既定では、540 ピクセルを上限に親要素の幅まで広がります。 |
| `height`    | `number \| string`       | 投稿をこの高さの中でスクロールさせます。既定では、投稿と同じ高さになります。                                      |
| `linkText`  | `string`                 | リンクの文。既定値は `View post on Instagram`。                                                                   |
| `fallback`  | `Snippet`                | リンクの代わりに表示する内容。                                                                                    |
| `title`     | `string`                 | スクリーンリーダー向けの iframe のタイトル。既定値は `Instagram post`。                                           |
| `onLoad`    | `() => void`             | 投稿が表示されたときに呼ばれます。                                                                                |
| `onError`   | `(error: Error) => void` | Instagram が投稿を表示しないときに呼ばれます。投稿が削除された、公開されていない、ブロックされたなどの場合です。  |

そのほかの HTML 属性は、投稿を囲む要素に渡されます。

- ストーリーズと、シェアボタンで得られる `/share/` を含むリンクは埋め込めません。コンポーネントが画面に近づくと `onError` が呼ばれ、表示はリンクのままになります。`/share/` のリンクは、ブラウザで開いたときに表示されるアドレスを代わりに指定してください。存在しないプロフィールでは Instagram が独自のページを表示するので、`onError` は呼ばれません。
- 投稿を表示できないときは、リンクが残ります。検索エンジンのためなどで投稿の文をページに残すには、`fallback` に引用してください。
- コンポーネントは、4:5 の写真や動画の投稿を文なしで表示したときの高さを確保します。`captioned` を付けた投稿、プロフィール、以前の正方形の写真が画面内で表示されると、ページの内容が動きます。それより高い投稿では、`style="min-height: 1000px"` のように、ページで表示される高さを指定してください。
- 投稿は Instagram から読み込まれ、Instagram は cookie を設定します。訪問者が同意するまで何も読み込まないようにするには、コンポーネントを `{#if}` の中に置き、`{:else}` に自分で書いたリンクを置いてください。
- `url`、`captioned`、`width`、`height`、`linkText` は `react-social-media-embed` と同じです。`react-social-media-embed` の投稿は親要素の幅いっぱいに広がります。同じ表示にするには `width="100%"` を指定してください。`placeholder` で始まる props の代わりに `fallback` があります。`scriptLoadDisabled` や `retryDelay` など、スクリプトのための props はありません。

## Google マップの埋め込み

`GoogleMapsEmbed` は [Maps Embed API](https://developers.google.com/maps/documentation/embed/embedding-map) の iframe を描画します。既定では遅延読み込みになります。

```svelte
<script>
  import { GoogleMapsEmbed } from 'svelte-third-parties/google';
</script>

<GoogleMapsEmbed apiKey="XYZ" mode="place" q="東京駅" width="100%" height={300} />
```

| Prop              | 型                                                              | 説明                                                                         |
| ----------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `apiKey`          | `string`                                                        | 必須。API キー。訪問者からも見えるので、利用できるサイトを制限してください。 |
| `mode`            | `'place' \| 'view' \| 'directions' \| 'streetview' \| 'search'` | 必須。地図のモード。                                                         |
| `width`           | `number \| string`                                              | 数値はピクセル、`100%` などの文字列はそのまま使われます。                    |
| `height`          | `number \| string`                                              | 数値はピクセル、文字列はそのまま使われます。                                 |
| `style`           | `string`                                                        | iframe のスタイル。                                                          |
| `loading`         | `'eager' \| 'lazy'`                                             | 既定値は `lazy` です。最初から画面に見える地図では `eager` を使います。      |
| `allowfullscreen` | `boolean`                                                       | 既定値は `true` です。                                                       |
| `title`           | `string`                                                        | 読み上げに使われる iframe の名前。既定値は `Google Maps` です。              |

そのほかの HTML 属性は iframe に渡されます。

残りの prop は、各モードのパラメーターです。

| モード       | 必須                    | 任意                                        |
| ------------ | ----------------------- | ------------------------------------------- |
| `place`      | `q`                     |                                             |
| `search`     | `q`                     |                                             |
| `view`       | `center`                |                                             |
| `directions` | `origin`、`destination` | `waypoints`、`travelMode`、`avoid`、`units` |
| `streetview` | `location` か `pano`    | `heading`、`pitch`、`fov`                   |

どのモードでも `center`、`zoom`、`maptype`、`language`、`region` を指定できます。`travelMode` は、API の `mode` パラメーターとして送られます。

## 操作できる Google マップ

`svelte-third-parties/google-maps` は、独自のマーカーや情報ウィンドウを置ける地図を [Maps JavaScript API](https://developers.google.com/maps/documentation/javascript) で描画し、住所の入力を補完します。コンポーネントの名前と prop は [`@vis.gl/react-google-maps`](https://visgl.github.io/react-google-maps/) と同じで、`MarkerClusterer` と、住所の入力欄 [`PlaceAutocomplete`](#placeautocomplete) はこのパッケージだけにあります。1 つの場所を示すだけなら、[`GoogleMapsEmbed`](#google-マップの埋め込み) や [`StaticMap`](#staticmap) のほうが軽く済みます。

```svelte
<script>
  import { APIProvider, AdvancedMarker, InfoWindow, Map } from 'svelte-third-parties/google-maps';

  const station = { lat: 35.681, lng: 139.767 };
  let marker = $state.raw();
  let open = $state(false);
</script>

<APIProvider apiKey="XYZ">
  <Map defaultCenter={station} defaultZoom={14} mapId="MAP_ID" style="height: 400px">
    <AdvancedMarker position={station} title="東京駅" onClick={() => (open = true)} bind:marker />
    {#if open}
      <InfoWindow anchor={marker} onClose={() => (open = false)}>東京駅</InfoWindow>
    {/if}
  </Map>
</APIProvider>
```

地図は親要素の大きさに合わせて広がるので、地図か親要素に高さを指定してください。マーカーには[マップ ID](https://developers.google.com/maps/documentation/javascript/map-ids/get-map-id) が必要です。試すだけなら `DEMO_MAP_ID` も使えます。

地図が画面に近づくと、API が読み込まれて地図が作られます。Google の料金は作られた地図の数で決まるので、訪問者がスクロールしなかった地図には料金がかかりません。最初から画面に見える地図では `loading="eager"` を使います。

### `APIProvider`

| Prop                 | 型                         | 説明                                                                                                                          |
| -------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `apiKey`             | `string`                   | 必須。API キー。訪問者からも見えるので、利用できるサイトを制限してください。                                                  |
| `language`           | `string`                   | 地名や操作ボタンの言語。指定しなければ、Google がブラウザの言語を使います。                                                   |
| `region`             | `string`                   | 地域。2 文字のコードで指定します。                                                                                            |
| `version`            | `string`                   | API の[バージョン](https://developers.google.com/maps/documentation/javascript/versions)。`weekly` や `quarterly` などです。  |
| `libraries`          | `string[]`                 | API と一緒に読み込むライブラリ。コンポーネントに必要なものは、指定しなくても読み込まれます。                                  |
| `authReferrerPolicy` | `'origin'`                 | キーの確認のときに、ページのオリジンだけを Google に送ります。                                                                |
| `channel`            | `number`                   | Google のレポートで使用量を分けるための、0 から 999 までの数値。                                                              |
| `nonce`              | `string`                   | script 要素の nonce。                                                                                                         |
| `onLoad`             | `() => void`               | API を読み込んだときに呼ばれます。                                                                                            |
| `onError`            | `(error: unknown) => void` | コンテンツブロッカーなどで読み込みに失敗したときと、Google がキーを受け付けなかったとき、場所の検索を断ったときに呼ばれます。 |

API は 1 つのページで 1 回だけ読み込まれます。最初に読み込んだ地図か入力欄の `APIProvider` の設定が、次にページ全体が読み込まれるまで、すべてに使われます。

### `Map`

| Prop                                                            | 型                             | 説明                                                                                                              |
| --------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `defaultCenter`、`defaultZoom`、`defaultHeading`、`defaultTilt` | `{ lat, lng }`、`number`       | 地図の最初の位置。                                                                                                |
| `defaultBounds`                                                 | `{ north, south, east, west }` | 最初の位置を範囲で指定します。`padding`（ピクセル）も指定できます。                                               |
| `center`、`zoom`、`heading`、`tilt`                             | `{ lat, lng }`、`number`       | 値が変わるたびに、地図がそこへ動きます。訪問者も地図を動かせます。                                                |
| `mapId`                                                         | `string`                       | マップ ID。マーカーに必要です。                                                                                   |
| `colorScheme`                                                   | `string`                       | `LIGHT`、`DARK`、`FOLLOW_SYSTEM` のどれか。`mapId` と同じく、変えると地図が作り直され、その分の料金もかかります。 |
| `loading`                                                       | `'lazy' \| 'eager'`            | 既定値は `lazy` です。最初から画面に見える地図では `eager` を使います。                                           |
| `placeholder`                                                   | `Snippet`                      | 地図ができるまでの表示。読み込みに失敗した場合と、Google がキーを受け付けなかった場合も表示されます。             |
| `id`                                                            | `string`                       | 要素の `id`。`useMap(id)` で地図を探す名前にもなります。                                                          |
| `class`、`style`                                                | `string`                       | 地図の外側の要素に使われます。クラスはグローバル CSS に書いてください。                                           |

`gestureHandling` や `disableDefaultUI` など、そのほかの [API のオプション](https://developers.google.com/maps/documentation/javascript/reference/map#MapOptions)も prop として指定できます。

ハンドラーは `onClick`、`onDblclick`、`onContextmenu`、`onMousemove`、`onMouseover`、`onMouseout`、`onDragstart`、`onDrag`、`onDragend`、`onCameraChanged`、`onBoundsChanged`、`onCenterChanged`、`onZoomChanged`、`onHeadingChanged`、`onTiltChanged`、`onIdle`、`onTilesLoaded`、`onProjectionChanged`、`onMapTypeIdChanged`、`onRenderingTypeChanged`、`onMapCapabilitiesChanged`、`onIsFractionalZoomEnabledChanged` です。渡されるイベントには `map` と `detail` があります。`detail` の中身は、マウスのイベントでは `latLng` と `placeId`、地図の位置のイベントでは `center`、`zoom`、`bounds`、`heading`、`tilt` です。状態を地図に合わせるには、位置を書き戻します。

```svelte
<Map {center} {zoom} onCameraChanged={({ detail }) => ({ center, zoom } = detail)} />
```

### `AdvancedMarker` と `Pin`

| Prop                                                     | 型                      | 説明                                                                                                                                      |
| -------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `position`                                               | `{ lat, lng }`          | マーカーの位置。                                                                                                                          |
| `title`                                                  | `string`                | 読み上げに使われる名前。ツールチップにも表示されます。                                                                                    |
| `children`                                               | `Snippet`               | ピンの代わりに表示する内容。`class` と `style` は、この内容の要素に使われます。                                                           |
| `onClick`                                                | `(event) => void`       | クリックと Enter キーで呼ばれます。指定すると、マーカーがボタンになります。                                                               |
| `onDragStart`、`onDrag`、`onDragEnd`                     | `(event) => void`       | 指定すると、マーカーをドラッグできるようになります。新しい位置は `event.latLng` です。                                                    |
| `onMouseEnter`、`onMouseLeave`、`onKeyDown`、`onKeyUp`   | `(event) => void`       | 要素のイベント。                                                                                                                          |
| `draggable`、`clickable`                                 | `boolean`               | ハンドラーの有無で決まる動作を変えるときに指定します。                                                                                    |
| `zIndex`、`anchorLeft`、`anchorTop`、`collisionBehavior` | `number`、`string`      | [API のオプション](https://developers.google.com/maps/documentation/javascript/reference/advanced-markers#AdvancedMarkerElementOptions)。 |
| `marker`                                                 | `AdvancedMarkerElement` | マーカーそのもの。`bind:marker` で受け取ります。                                                                                          |

`onClick` のあるマーカーの中に、ボタン、リンク、入力欄を置くことは、Google がサポートしていません。フォーカスと Enter キーがマーカーに渡ります。キーボードでも使えるように、`InfoWindow` の中に置いてください。

`Pin` は、既定のピンの見た目を変えます。`background`、`borderColor`、`glyphColor`、`glyphText`、`glyphSrc`、`scale` を指定できます。

```svelte
<AdvancedMarker position={station}><Pin background="#0f9d58" borderColor="#006425" glyphText="A" /></AdvancedMarker>
```

### `MarkerClusterer`

`MarkerClusterer` は、近くにあるマーカーを 1 つのクラスターにまとめます。内部では [`@googlemaps/markerclusterer`](https://github.com/googlemaps/js-markerclusterer) を使います。クラスターをクリックすると、中のマーカーが見える範囲まで拡大します。このライブラリは、コンポーネントを表示したページだけでダウンロードされます。

```svelte
<MarkerClusterer algorithmOptions={{ radius: 80 }}>
  {#each stations as station (station.id)}
    <AdvancedMarker position={station.position} title={station.name} />
  {/each}

  {#snippet cluster({ count })}
    <span class="cluster">{count} 駅</span>
  {/snippet}
</MarkerClusterer>
```

| Prop               | 型                                 | 説明                                                                                                                                                                                                     |
| ------------------ | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children`         | `Snippet`                          | `AdvancedMarker` を並べます。                                                                                                                                                                            |
| `cluster`          | `Snippet<[Cluster, ClusterStats]>` | 数字の入った円の代わりに表示する内容。1 つ目の引数で `count`、`position`、`markers` を受け取ります。                                                                                                     |
| `onClusterClick`   | `(event, cluster, map) => void`    | 拡大する代わりに実行されます。                                                                                                                                                                           |
| `algorithmOptions` | `object`                           | まとめる範囲のピクセル数 `radius`（既定値は 60）、クラスターを作る最大のズーム `maxZoom`（既定値は 16）、`minPoints` など、[supercluster のオプション](https://github.com/mapbox/supercluster#options)。 |
| `renderer`         | `Renderer`                         | クラスターのマーカーを作るオブジェクト。すでにあるコードを使うときに指定します。`cluster` があれば、そちらが優先されます。                                                                               |
| `clusterer`        | `MarkerClusterer`                  | クラスタリングのオブジェクト。`bind:clusterer` で受け取ります。                                                                                                                                          |

- 既定のクラスターでは、読み上げに使われる名前が `Cluster of 3 markers` という英語になります。ページの言語に合わせるには `cluster` を使ってください。
- マーカーがクラスターに入ると、そのマーカーの `InfoWindow` は閉じます。
- 訪問者がマーカーをドラッグしている間、クラスターは変わりません。マーカーを離したときに描き直されます。
- 別のアルゴリズムを使うには、[`useMap`](#usemap) から、ライブラリのクラスタリングを直接作ってください。

### `InfoWindow`

| Prop            | 型                      | 説明                                                                                                 |
| --------------- | ----------------------- | ---------------------------------------------------------------------------------------------------- |
| `anchor`        | `AdvancedMarkerElement` | ウィンドウが指すマーカー。`bind:marker` で受け取ったものを渡します。                                 |
| `position`      | `{ lat, lng }`          | マーカーを使わないときの位置。                                                                       |
| `children`      | `Snippet`               | 内容。`class` と `style` は、この内容の要素に使われます。                                            |
| `headerContent` | `string \| Snippet`     | ウィンドウの見出し。                                                                                 |
| `onClose`       | `() => void`            | ウィンドウが閉じたときに呼ばれます。もう一度開けるように、ここでコンポーネントを取り除いてください。 |
| `onCloseClick`  | `() => void`            | 訪問者が閉じるボタンを押したときに呼ばれます。                                                       |
| `shouldFocus`   | `boolean`               | 開いたときに、フォーカスをウィンドウの中へ移します。                                                 |
| `pixelOffset`   | `[number, number]`      | マーカーからの距離。右方向と下方向のピクセル数です。                                                 |

`maxWidth` や `disableAutoPan` など、そのほかの [API のオプション](https://developers.google.com/maps/documentation/javascript/reference/info-window#InfoWindowOptions)も prop として指定できます。ウィンドウは、マーカーの中ではなく隣に置いてください。

### `Circle`、`Polygon`、`Polyline`、`Rectangle`

```svelte
<script>
  import { Circle, Polygon } from 'svelte-third-parties/google-maps';

  const station = { lat: 35.681, lng: 139.767 };
  let area = $state.raw([
    { lat: 35.689, lng: 139.76 },
    { lat: 35.689, lng: 139.774 },
    { lat: 35.684, lng: 139.767 }
  ]);
</script>

<Circle center={station} radius={300} fillColor="#0f9d58" strokeWeight={1} />
<Polygon paths={area} onPathsChanged={([path]) => (area = path)} />
```

| コンポーネント | 形と位置                                          | 変更のハンドラー                                     | 図形そのもの     |
| -------------- | ------------------------------------------------- | ---------------------------------------------------- | ---------------- |
| `Circle`       | `center` と、メートル単位の `radius`              | `onCenterChanged(center)`、`onRadiusChanged(radius)` | `bind:circle`    |
| `Polygon`      | `paths`。複数のパスを渡すと、穴を空けられます     | `onPathsChanged(paths)`                              | `bind:polygon`   |
| `Polyline`     | `path`                                            | `onPathChanged(path)`                                | `bind:polyline`  |
| `Rectangle`    | `bounds`。`{ north, south, east, west }` の形です | `onBoundsChanged(bounds)`                            | `bind:rectangle` |

形と位置の値を変えると、図形もそのたびに変わります。`defaultCenter` や `defaultPaths` のように `default` を付けた prop は、最初の値だけを決めます。Routes API が返す[エンコードされたパス](https://developers.google.com/maps/documentation/utilities/polylinealgorithm)には、`encodedPath` か `encodedPaths` を使います。

変更のハンドラーを指定すると、訪問者が図形をドラッグしたり、頂点や大きさを変えたりできるようになります。`Circle` に `onCenterChanged` だけを指定した場合は、ドラッグだけができます。`onRadiusChanged` だけの場合は、大きさと中心を変えるハンドルが表示されます。ドラッグと編集の片方だけを許すには、`draggable` か `editable` を `false` にします。`Circle` と `Rectangle` のハンドラーは、prop の値で図形が動いたときにも呼ばれます。パスのハンドラーは、prop の変更では呼ばれません。呼ばれるのは、訪問者が図形や頂点を動かしたときと、`polygon.getPath().setAt()` のようにコードから頂点を変えたときです。

そのほかに、ポインターのハンドラー `onClick`、`onDblClick`、`onContextMenu`、`onMouseDown`、`onMouseMove`、`onMouseUp`、`onMouseOver`、`onMouseOut` と、ドラッグのハンドラー `onDragStart`、`onDrag`、`onDragEnd` があります。ドラッグできず、ポインターのハンドラーもない図形をクリックすると、下の地図がクリックされます。`clickable` で変更できます。

`fillColor`、`strokeWeight`、`zIndex` など、そのほかの [API のオプション](https://developers.google.com/maps/documentation/javascript/reference/polygon)も prop として指定できます。

### `MapControl`

`MapControl` は、Google の操作ボタンの並びに独自の要素を置きます。`position` には [`ControlPosition`](https://developers.google.com/maps/documentation/javascript/reference/control#ControlPosition) の定数を指定します。`class` と `style` は、内容の外側の要素に使われます。

```svelte
<MapControl position={ControlPosition.TOP_RIGHT}>
  <button onclick={() => (open = true)}>駅の説明を見る</button>
</MapControl>
```

### `useMap`

`useMap()` を `Map` の中のコンポーネントで呼ぶと、[地図そのもの](https://developers.google.com/maps/documentation/javascript/reference/map#Map)を使えます。専用のコンポーネントがない機能は、ここから呼び出してください。地図ができるまで `current` は `undefined` です。`Map` の外でも `APIProvider` の中なら、`useMap(id)` で `id` の一致する地図を、`useMap()` で `id` のない地図を使えます。

```svelte
<!-- Traffic.svelte（Map の中で使う） -->
<script>
  import { useMap } from 'svelte-third-parties/google-maps';

  const map = useMap();

  $effect(() => {
    if (!map.current) return;
    const traffic = new google.maps.TrafficLayer({ map: map.current });
    return () => traffic.setMap(null);
  });
</script>
```

`google.maps` の型は、このパッケージに含まれています。

### `PlaceAutocomplete`

`PlaceAutocomplete` は、住所や場所の名前の入力を補完するテキスト欄です。[Google の入力欄](https://developers.google.com/maps/documentation/javascript/place-autocomplete-element)を使うので、候補の一覧、キーボード操作、Google が表示を求めているロゴがそろっています。地図は要りません。API キーでは、Maps JavaScript API に加えて Places API (New) を有効にしてください。

```svelte
<script>
  import { APIProvider, PlaceAutocomplete } from 'svelte-third-parties/google-maps';

  let address = $state('');
  let place = $state.raw();
</script>

<APIProvider apiKey="XYZ">
  <form method="POST">
    <label for="address">住所</label>
    <PlaceAutocomplete
      id="address"
      name="address"
      includedRegionCodes={['jp']}
      fields={['formattedAddress', 'location']}
      onPlaceSelect={(selected) => (place = selected)}
      bind:value={address}
    />
    <button>送信</button>
  </form>
</APIProvider>
```

はじめは、同じ大きさの普通の `<input>` が表示されます。欄が画面に近づくと API が読み込まれ、Google の入力欄に入れ替わります。訪問者が入力している間は入れ替わりません。コンテンツブロッカーが Google を止めたときは普通の欄が残り、フォームはそのまま使えます。

| Prop            | 型                       | 説明                                                                                                                                                                                          |
| --------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`         | `string`                 | 欄の文字。`bind:value` で使えます。フォームが送るのもこの文字です。                                                                                                                           |
| `fields`        | `string[]`               | 選ばれた場所について読み込む[フィールド](https://developers.google.com/maps/documentation/javascript/place-class-data-fields)。`formattedAddress` や `location` などです。                    |
| `onPlaceSelect` | `(place: Place) => void` | 訪問者が場所を選び、`fields` を読み込んだあとに呼ばれます。`fields` がなければ、[場所](https://developers.google.com/maps/documentation/javascript/reference/place)には `id` だけが入ります。 |
| `loading`       | `'lazy' \| 'eager'`      | 既定値は `lazy`。最初から画面に見える欄では `eager` を使います。                                                                                                                              |

`name`、`placeholder`、`maxlength`、`disabled`、`readonly` は `<input>` と同じように使えます。欄の名前は `<label>` か `aria-label` で付けてください。Google の[ほかのオプション](https://developers.google.com/maps/documentation/javascript/reference/places-widget#PlaceAutocompleteElementOptions)も prop です。`includedRegionCodes`、`includedPrimaryTypes`、`locationBias`、`locationRestriction`、`origin`、`requestedLanguage`、`requestedRegion`、`unitSystem`、`description`、`noInputIcon`、`noClearButton`、`futureOpeningBusinessesIncluded`、`pureServiceAreaBusinessesIncluded`、`internalUsageAttributionIds` を使えます。

- 訪問者が場所を選ばずに入力した文字も、フォームから送られます。`required` は効きません。届いた内容はサーバーで確かめてください。
- 読み込むフィールドには Google の料金がかかり、金額はフィールドによって違います。必要なものだけを指定してください。
- Places API (New) が有効でないときなど、Google が場所の検索を断ったときは、`APIProvider` の `onError` が呼ばれます。

`class` はグローバルな CSS で定義してください。Google の入力欄で変えられるのは、大きさ、`border`、`border-radius`、`background-color`、`color`、`color-scheme`、フォントです。ほかの部分は、`.address::part(prediction-list)` のように [`::part()`](https://developers.google.com/maps/documentation/javascript/reference/places-widget#PlaceAutocompleteElement-Parts) で指定します。欄の `color-scheme` はページに合わせます。

### `useAutocompleteSuggestions`

`useAutocompleteSuggestions` はデータだけを返すので、独自の入力欄と一覧に使えます。`APIProvider` の中のコンポーネントで呼んでください。

```svelte
<!-- AddressSearch.svelte（APIProvider の中で使う） -->
<script>
  import { useAutocompleteSuggestions } from 'svelte-third-parties/google-maps';

  let text = $state('');
  let place = $state.raw();

  const search = useAutocompleteSuggestions(
    () => text,
    () => ({ includedRegionCodes: ['jp'] })
  );

  async function choose(suggestion) {
    text = suggestion.placePrediction.text.text;
    place = await search.fetchPlace(suggestion, ['formattedAddress', 'location']);
  }
</script>

<input aria-label="住所" autocomplete="off" bind:value={text} />
{#if search.suggestions.length}
  <ul>
    {#each search.suggestions as suggestion (suggestion.placePrediction.placeId)}
      <li>
        <button type="button" onclick={() => choose(suggestion)}>{suggestion.placePrediction.text.text}</button>
      </li>
    {/each}
  </ul>
  <img src="/google-maps-logo.svg" alt="Google Maps" height="18" />
{/if}
```

1 つ目の関数は検索する文字を、2 つ目の関数は[リクエストのオプション](https://developers.google.com/maps/documentation/javascript/reference/autocomplete-data#AutocompleteRequest)を返します。中で使っている state が変わると、候補も更新されます。リクエストは、文字が 200 ミリ秒変わらなかったときに送られます。この時間は、3 つ目の引数の `{ debounce: 300 }` で変えられます。

| 戻り値                           | 説明                                                                                                                                                 |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `suggestions`                    | [候補](https://developers.google.com/maps/documentation/javascript/reference/autocomplete-data#AutocompleteSuggestion)。次の候補が届くまで残ります。 |
| `isLoading`                      | リクエストの途中かどうか。                                                                                                                           |
| `error`                          | 最後のリクエストが失敗した理由。`APIProvider` の `onError` も呼ばれます。                                                                            |
| `fetchPlace(suggestion, fields)` | 選ばれた場所のフィールドを読み込み、候補を消します。Google が断ると、Promise は reject されます。                                                    |
| `resetSession()`                 | 候補を消して、新しいセッションを始めます。`fetchPlace` を使わずに検索を終えるときだけ必要です。                                                      |

Google は、場所を選ぶまでのリクエストを 1 つの[セッション](https://developers.google.com/maps/documentation/javascript/place-autocomplete-data#session-tokens)にまとめて料金を計算します。セッションはこの関数が管理します。選ばれた候補の文字と、その場所の住所と名前は、欄に書き込んでも検索し直しません。

Google は、Google マップの上にない候補のそばにロゴを表示することを求めています。ロゴは[ダウンロードできます](https://developers.google.com/maps/documentation/places/web-service/policies#logo-attribution)。

### `useMapsLibrary`

`useMapsLibrary(name)` は、[API のライブラリ](https://developers.google.com/maps/documentation/javascript/libraries)を読み込みます。地図のないページでも使えます。読み込みが終わるまで `current` は `undefined` です。

```svelte
<!-- Distance.svelte（APIProvider の中で使う） -->
<script>
  import { useMapsLibrary } from 'svelte-third-parties/google-maps';

  let { from, to } = $props();

  const geometry = useMapsLibrary('geometry');
  const meters = $derived(geometry.current?.spherical.computeDistanceBetween(from, to));
</script>

{#if meters}<p>{Math.round(meters / 1000)} km</p>{/if}
```

### `StaticMap`

`StaticMap` は、[Maps Static API](https://developers.google.com/maps/documentation/maps-static/overview) の画像で地図を表示します。`APIProvider` も JavaScript も要らないので、`csr = false` のページでも使えます。API キーでは、この API を有効にしてください。

```svelte
<script>
  import { createStaticMapsUrl, StaticMap } from 'svelte-third-parties/google-maps';

  const url = createStaticMapsUrl({
    apiKey: 'XYZ',
    width: 600,
    height: 300,
    scale: 2,
    center: '東京駅',
    zoom: 14,
    markers: [{ location: '東京駅', color: 'red' }]
  });
</script>

<StaticMap {url} alt="東京駅周辺の地図" width="600" height="300" />
```

`createStaticMapsUrl` では、`apiKey`、`width`、`height` が必須です。画像の大きさは最大で 640 × 640 ピクセルです。`scale: 2` を指定すると、高精細な画面向けに画素数が 2 倍になります。ほかに `center`、`zoom`、`format`、`mapType`、`language`、`region`、`mapId`、`markers`、`paths`、`visible`、`style` を指定できます。場所は `{ lat, lng }` か地名で書きます。表示する範囲が `markers`、`paths`、`visible` で決まる場合、`center` と `zoom` は不要です。

`class` や `onerror` など、`StaticMap` のそのほかの属性は `<img>` に渡されます。画像は画面に近づいてから読み込まれます。すぐに読み込むには `loading="eager"` を指定します。幅は、`width` を指定しなければ親要素に合わせて広がります。`alt` には、地図が何を示しているかを書いてください。

API キーは URL に含まれ、誰でも見られます。使えるサイトと API を[制限](https://developers.google.com/maps/documentation/maps-static/get-api-key#restrict_key)してください。[デジタル署名](https://developers.google.com/maps/documentation/maps-static/digital-signature)には秘密の値を使うので、ブラウザではなくサーバーで URL に付けてください。

### `@vis.gl/react-google-maps` からの移行

| React                                        | Svelte                                                                |
| -------------------------------------------- | --------------------------------------------------------------------- |
| `className`                                  | `class`                                                               |
| `useAdvancedMarkerRef()`                     | `let marker = $state.raw()` と `bind:marker`                          |
| `const map = useMap()`                       | `const map = useMap()` のあとに `map.current`                         |
| `useMapsLibrary('places')`                   | `const places = useMapsLibrary('places')` のあとに `places.current`   |
| `style={{ height: 400 }}`                    | `style="height: 400px"`                                               |
| `controlled`、`reuseMaps`                    | ありません。`center` と `zoom` は、地図をその位置に固定しません       |
| 自分で作った図形を渡す `polygon`、`polyline` | 同じ。最初から渡した場合だけ使われます                                |
| 図形の `ref`                                 | `bind:circle`、`bind:polygon`、`bind:polyline`、`bind:rectangle`      |
| `MVCArray` で渡すパス                        | 座標の配列                                                            |
| effect の中の `new MarkerClusterer(…)`       | マーカーを `MarkerClusterer` で囲む                                   |
| `Marker`、3D 地図                            | ありません。`AdvancedMarker` か、`useMap()` から API を使ってください |

### `react-google-autocomplete` と `use-places-autocomplete` からの移行

どちらも、Google が 2025 年 3 月から新しい利用者に提供していない古い API を使っています。このパッケージは後継の API を使うので、API キーで Places API (New) を有効にしてください。

| React                                                | Svelte                                                                                                                                                                                                                                                                 |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<Autocomplete apiKey="…" />`                        | `APIProvider` の中の `PlaceAutocomplete`。`apiKey` は `APIProvider` に渡します                                                                                                                                                                                         |
| `onPlaceSelected`                                    | `onPlaceSelect`                                                                                                                                                                                                                                                        |
| `options={{ fields }}`                               | `fields`。名前は新しい API のものを使います（`formattedAddress`、`location`、`displayName`、`addressComponents`）。指定しなければ何も読み込まれません                                                                                                                  |
| `componentRestrictions: { country: 'jp' }`           | `includedRegionCodes={['jp']}`                                                                                                                                                                                                                                         |
| `types`                                              | `includedPrimaryTypes`。[新しい API の種類](https://developers.google.com/maps/documentation/javascript/place-types)を使います。`react-google-autocomplete` は `types` がないと市区町村だけを探します。同じにするには `includedPrimaryTypes={['(cities)']}` を渡します |
| `place.formatted_address`、`place.geometry.location` | `place.formattedAddress`、`place.location`                                                                                                                                                                                                                             |
| `usePlacesWidget`                                    | 自分の `<input>` の代わりに `PlaceAutocomplete`                                                                                                                                                                                                                        |
| `usePlacesAutocompleteService`                       | `useAutocompleteSuggestions`                                                                                                                                                                                                                                           |
| `usePlacesAutocomplete({ requestOptions })`          | `useAutocompleteSuggestions(() => text, () => requestOptions)`                                                                                                                                                                                                         |
| `setValue(text, false)`、`clearSuggestions()`        | `fetchPlace` のあとは不要                                                                                                                                                                                                                                              |
| `suggestions.data`、`description`                    | `search.suggestions`、`placePrediction.text.text`                                                                                                                                                                                                                      |
| `getGeocode`、`getLatLng`、`getDetails`              | `search.fetchPlace(suggestion, ['location'])`                                                                                                                                                                                                                          |

## Leaflet の地図

`svelte-third-parties/leaflet` は、[Leaflet](https://leafletjs.com/) で地図を描画します。Leaflet 自体にキーは要らず、どの提供元の地図タイルも表示できます。コンポーネントの名前と prop は [`react-leaflet`](https://react-leaflet.js.org/) 5 と同じです。このパッケージのほかに Leaflet 1.9 をインストールします。TypeScript では型も必要です。

```sh
npm install leaflet
npm install --save-dev @types/leaflet
```

```svelte
<script>
  import { MapContainer, Marker, Popup, TileLayer } from 'svelte-third-parties/leaflet';

  const station = [35.681, 139.767];
  const url = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const attribution = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
</script>

<MapContainer center={station} zoom={14} style="height: 400px">
  <TileLayer {url} {attribution} />
  <Marker position={station} alt="東京駅">
    <Popup>東京駅</Popup>
  </Marker>
</MapContainer>
```

- 地図は親要素の大きさに合わせて広がるので、地図か親要素に高さを指定してください。
- タイルの `url` は script の中に書きます。Svelte のマークアップでは `{z}` が式として扱われるためです。
- Leaflet の本体とピンの画像は、地図が画面に近づくと読み込まれます。CSS はページの CSS に含まれます。最初から画面に見える地図では `loading="eager"` を使います。
- ページはふだんどおりサーバーで描画されます。地図の場所には `placeholder` が入ります。
- OpenStreetMap のタイルサーバーは、ボランティアが運営しています。訪問者の多いサイトで使う前に、[利用規約](https://operations.osmfoundation.org/policies/tiles/)を確認してください。ほかの提供元では、キーを含む URL が発行されます。

### `MapContainer`

| Prop                      | 型                         | 説明                                                                                                                                    |
| ------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `center`、`zoom`          | `[lat, lng]`、`number`     | 値が変わるたびに、地図がそこへ動きます。訪問者も地図を動かせます。                                                                      |
| `bounds`、`boundsOptions` | `[[lat, lng], [lat, lng]]` | `center` と `zoom` の代わりに表示する範囲と、その[オプション](https://leafletjs.com/reference.html#fitbounds-options)。                 |
| `eventHandlers`           | `object`                   | `click` や `moveend` など、[地図のイベント](https://leafletjs.com/reference.html#map-event)のハンドラー。イベントの名前をキーにします。 |
| `whenReady`               | `() => void`               | 地図が最初の場所を表示したときに呼ばれます。                                                                                            |
| `crs`                     | `string \| CRS`            | [座標系](https://leafletjs.com/reference.html#crs)。間取り図やゲームの地図では `Simple` を使います。                                    |
| `loading`                 | `'lazy' \| 'eager'`        | 既定値は `lazy` です。最初から画面に見える地図では `eager` を使います。                                                                 |
| `placeholder`             | `Snippet`                  | 地図ができるまでの表示。                                                                                                                |
| `aria-label`              | `string`                   | 読み上げに使われる地図の名前。指定すると、地図がページの領域（region）になります。                                                      |
| `id`、`class`、`style`    | `string`                   | 地図の要素に使われます。クラスはグローバル CSS に書いてください。                                                                       |
| `map`                     | `Map`                      | [地図そのもの](https://leafletjs.com/reference.html#map)。`bind:map` で受け取ります。                                                   |

`scrollWheelZoom` や `maxBounds` など、そのほかの [Leaflet のオプション](https://leafletjs.com/reference.html#map-option)も prop として指定できます。使われるのは地図を作るときだけです。あとから変えるには、`{#key}` か地図のメソッドを使います。地図の要素の大きさが変わると、足りないタイルは自動で読み込まれます。

自分の state を地図に合わせておくには、地図の位置を書き戻します。

```svelte
<MapContainer
  {center}
  {zoom}
  eventHandlers={{
    moveend: ({ target }) => {
      center = target.getCenter();
      zoom = target.getZoom();
    }
  }}
/>
```

### `TileLayer`

`TileLayer` には `url` と、`maxZoom` や `subdomains` などの [Leaflet のオプション](https://leafletjs.com/reference.html#tilelayer)を渡します。`url`、`opacity`、`zIndex`、`attribution` は、あとから変えられます。`attribution` は出典を示す HTML で、多くの提供元が表示を求めています。`eventHandlers` と `bind:tileLayer` の使い方は、ほかのコンポーネントと同じです。

[WMS](https://leafletjs.com/reference.html#tilelayer-wms) サーバーの地図には `WMSTileLayer` を使います。`layers`、`styles`、`format`、`transparent`、`version` を指定でき、サーバーに送るそのほかのパラメーターは `params` に渡します。`version` 以外は、あとから変えられます。

```svelte
<WMSTileLayer {url} layers="rain" format="image/png" transparent params={{ time }} />
```

### `Marker`

| Prop            | 型                          | 説明                                                                                                                                                                  |
| --------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `position`      | `[lat, lng]`                | マーカーの位置。                                                                                                                                                      |
| `icon`          | `Snippet \| object \| Icon` | ピンの代わりに表示する内容。[`Icon`](https://leafletjs.com/reference.html#icon) か [`DivIcon`](https://leafletjs.com/reference.html#divicon) のオプションも渡せます。 |
| `draggable`     | `boolean`                   | 訪問者がマーカーをドラッグできるようにします。                                                                                                                        |
| `opacity`       | `number`                    | 既定値は 1 です。                                                                                                                                                     |
| `zIndexOffset`  | `number`                    | 1000 などを指定すると、ほかのマーカーより手前に表示されます。                                                                                                         |
| `alt`、`title`  | `string`                    | 読み上げに使われるピンの名前と、ブラウザのツールチップ。                                                                                                              |
| `eventHandlers` | `object`                    | `click` や `dragend` など、[マーカーのイベント](https://leafletjs.com/reference.html#marker-event)のハンドラー。                                                      |
| `children`      | `Snippet`                   | マーカーの `Popup` と `Tooltip`。                                                                                                                                     |
| `marker`        | `Marker`                    | [マーカーそのもの](https://leafletjs.com/reference.html#marker)。`bind:marker` で受け取ります。                                                                       |

最初の 5 つの prop は、いつでも変えられます。そのほかの [Leaflet のオプション](https://leafletjs.com/reference.html#marker-option)も prop として指定できます。

スニペットを渡すと、その内容の中心が位置に重なります。画像を使うには、オプションを渡します。`iconAnchor` は、画像のどの点を位置に重ねるかを表します。

```svelte
<Marker position={station}>
  {#snippet icon()}<span class="price">¥ 1,200</span>{/snippet}
  <Popup>2 人部屋</Popup>
</Marker>

<Marker position={hotel} icon={{ iconUrl: '/hotel.svg', iconSize: [30, 40], iconAnchor: [15, 40] }} alt="ホテル" />
```

ボタン、リンク、入力欄は `Popup` の中に置いてください。マーカー自体がフォーカスを受け取り、Enter キーでポップアップを開くためです。

### `Popup` と `Tooltip`

`Marker` の中に置いたポップアップは、クリックで開きます。ツールチップは、ポインターを重ねたときと、マーカーにフォーカスがあるときに開きます。内容が描画されるのは開いている間だけで、内容の大きさが変わると枠も合わせて変わります。

[図形](#図形)、画像、`GeoJSON`、`FeatureGroup` の中でも同じように動きます。これらの外に置くと `position` の位置で開き、位置が変わるたびにもう一度開きます。ポップアップが閉じたことは、`remove` のハンドラーでわかります。

```svelte
<Popup position={place} eventHandlers={{ remove: () => (place = undefined) }}>ここ</Popup>
```

`maxWidth` や `autoClose` などの[ポップアップのオプション](https://leafletjs.com/reference.html#popup-option)と、`permanent` や `direction` などの[ツールチップのオプション](https://leafletjs.com/reference.html#tooltip-option)は、prop として指定します。使われるのはコンポーネントを作るときだけです。コードからポップアップを開くには、`bind:marker` で受け取ったマーカーの `marker.openPopup()` を呼びます。最初から開いておくには、`add` イベントを使います。

```svelte
<Marker position={station} eventHandlers={{ add: ({ target }) => target.openPopup() }}>
  <Popup>東京駅</Popup>
</Marker>
```

### `ZoomControl`、`ScaleControl`、`AttributionControl`

拡大と縮小のボタンと出典の表示は、はじめから地図にあります。ボタンを別の隅に移すには、もとのボタンを消します。

```svelte
<MapContainer center={station} zoom={14} zoomControl={false} style="height: 400px">
  <ZoomControl position="bottomright" />
  <ScaleControl imperial={false} />
</MapContainer>
```

`position` はあとから変えられます。そのほかの[オプション](https://leafletjs.com/reference.html#control-zoom)が使われるのは、作るときだけです。`attributionControl={false}` と `<AttributionControl prefix={false} />` を組み合わせると、出典の表示から Leaflet へのリンクが消えます。

### 図形

`Circle`、`CircleMarker`、`Polyline`、`Polygon`、`Rectangle` は、地図に図形を描きます。中に置いた `Popup` と `Tooltip` は、その図形のものになります。

```svelte
<Circle center={station} radius={300} pathOptions={{ color: 'green' }}>
  <Popup>駅から 300 m</Popup>
</Circle>

<Polyline positions={route} weight={5} dashArray="8" />
```

| コンポーネント | 場所を表す prop            | 説明                                                                                                  |
| -------------- | -------------------------- | ----------------------------------------------------------------------------------------------------- |
| `Circle`       | `center`、`radius`         | 半径の単位はメートルです。                                                                            |
| `CircleMarker` | `center`、`radius`         | 半径の単位はピクセルで、地図を拡大しても変わりません。                                                |
| `Polyline`     | `positions`                | 点の配列か、線の配列。                                                                                |
| `Polygon`      | `positions`                | 角の配列。配列の配列では、外側の輪郭のあとに穴が続きます。もう 1 段深くすると、複数の領域になります。 |
| `Rectangle`    | `[[lat, lng], [lat, lng]]` | 向かい合う 2 つの角。`bounds` に渡します。                                                            |

`color`、`weight`、`fillOpacity`、`dashArray` などの[見た目](https://leafletjs.com/reference.html#path)は、`pathOptions` か、同じ名前の prop で指定します。両方に値があるときは `pathOptions` が使われます。場所と見た目は、いつでも変えられます。`$state` の配列をその場で書き換えても反映されます。指定をやめたオプションは、既定値に戻ります。`className` や `pane` など、そのほかのオプションが使われるのは、図形を作るときだけです。

### `GeoJSON`

`GeoJSON` は、[GeoJSON](https://geojson.org/) のオブジェクトに含まれる点、線、領域を表示します。`data` はあとから渡せます。新しいオブジェクトを渡すと、前の内容と入れ替わります。

```svelte
<script>
  import { GeoJSON, MapContainer, Popup } from 'svelte-third-parties/leaflet';

  let { data } = $props();
  let selected = $state.raw();
</script>

<MapContainer center={[36, 138]} zoom={5} style="height: 400px">
  <GeoJSON
    data={data.prefectures}
    style={(feature) => ({ color: feature === selected ? 'red' : 'gray' })}
    eventHandlers={{ click: ({ propagatedFrom }) => (selected = propagatedFrom.feature) }}
  >
    <Popup>{selected?.properties.name}</Popup>
  </GeoJSON>
</MapContainer>
```

- `style` には、見た目か、地物ごとに見た目を返す関数を渡します。関数の中で state を読むと、state の変化が見た目に反映されます。
- データは `$state.raw()` に入れてください。コンポーネントが見るのは新しいオブジェクトかどうかで、中身の書き換えは見ません。
- `pointToLayer`、`onEachFeature`、`filter` などの[オプション](https://leafletjs.com/reference.html#geojson-option)が使われるのは、地物を追加するときです。`style` が変わると、Leaflet は見た目を `style` から作り直します。`onEachFeature` で付けた見た目は、このとき消えます。

### `ImageOverlay`、`VideoOverlay`、`SVGOverlay`

向かい合う 2 つの角で決まる範囲に、画像、動画、SVG を重ねます。`bounds`、`opacity`、`zIndex` は、あとから変えられます。

```svelte
<ImageOverlay url="/plan.png" bounds={area} alt="公園の案内図" />

<VideoOverlay url="/clouds.mp4" bounds={area} muted play={isPlaying} />

<SVGOverlay bounds={area} attributes={{ viewBox: '0 0 100 100' }}>
  <circle cx="50" cy="50" r="40" fill={color} />
</SVGOverlay>
```

- `ImageOverlay` の `url` は、あとから変えられます。画像を読み込めないときは `errorOverlayUrl` の画像を表示します。
- `VideoOverlay` には、1 つの URL か、形式の違う URL の配列を渡します。1 つの URL なら、あとから変えられます。動画は自動で始まり、終わると最初から繰り返します。止めるには `autoplay={false}` や `loop={false}` を指定します。ブラウザが自動で再生するのは、`muted` を付けた動画だけです。`play` で再生と停止を切り替えられます。
- `SVGOverlay` の子は `<svg>` の中身になり、`attributes` は `<svg>` の属性になります。
- `click` などのイベントを受け取るには `interactive` を付けます。中に `Popup` か `Tooltip` がある画像と動画には要りません。

### `LayerGroup`、`FeatureGroup`、`LayersControl`

`LayersControl` は、地図の種類と表示する内容を訪問者が選べるボタンを追加します。1 つの項目に入れるレイヤーは 1 つです。複数のレイヤーは `LayerGroup` でまとめます。

```svelte
<LayersControl>
  <LayersControl.BaseLayer name="地図" checked>
    <TileLayer url={mapUrl} {attribution} />
  </LayersControl.BaseLayer>
  <LayersControl.BaseLayer name="写真">
    <TileLayer url={photoUrl} {attribution} />
  </LayersControl.BaseLayer>
  <LayersControl.Overlay name="駅" checked={showStations}>
    <LayerGroup>
      {#each stations as { id, name, position } (id)}
        <Marker {position} alt={name}><Popup>{name}</Popup></Marker>
      {/each}
    </LayerGroup>
  </LayersControl.Overlay>
</LayersControl>
```

- 訪問者の選択は、`checked` が変わるまで保たれます。選択の変化は、`MapContainer` の `baselayerchange`、`overlayadd`、`overlayremove` イベントでわかります。
- `name` は HTML として扱われ、使われるのは項目を作るときだけです。利用者が入力した文字列は、エスケープしてから渡してください。
- `LayersControl` の `position` と `collapsed` は、あとから変えられます。`collapsed={false}` では、一覧が開いたままになります。
- `LayerGroup` の中に置いた `position` 付きの `Popup` と `Tooltip` は、グループと一緒に表示され、一緒に消えます。

`FeatureGroup` の `pathOptions` は、中の図形に共通の見た目を付けます。図形ごとのオプションがあれば、そちらが使われます。`FeatureGroup` の直下に置いた `Popup` と `Tooltip` は、中のすべてのレイヤーで開きます。`eventHandlers` には、すべてのレイヤーのイベントが届きます。

### `Pane`

`Pane` は、重なりの順序を決めます。次の例では `z-index` が 450 なので、地名のタイルが図形（400）より上、ピン（600）より下に表示されます。

```svelte
<Pane name="labels" style="z-index: 450; pointer-events: none">
  <TileLayer url={labelsUrl} />
</Pane>
```

`name` は、地図の中で重ならない名前にします。`class` と `style` は、あとから変えられます。`Pane` の中のポップアップとツールチップも、その `Pane` に入ります。別の場所に出すには、`pane="popupPane"` のように `pane` を指定します。

### `useMap`、`useMapEvent`、`useMapEvents`

`MapContainer` の中のコンポーネントで呼ぶと、[地図そのもの](https://leafletjs.com/reference.html#map)が返ります。`useMapEvents` は、コンポーネントがある間だけイベントも受け取ります。イベントが 1 つなら `useMapEvent(type, handler)` を使えます。

```svelte
<!-- Place.svelte（MapContainer の中で使います） -->
<script>
  import { Marker, useMapEvents } from 'svelte-third-parties/leaflet';

  let position = $state.raw();
  const map = useMapEvents({
    click: ({ latlng }) => {
      position = latlng;
      map.panTo(latlng);
    }
  });
</script>

{#if position}
  <Marker {position} alt="選んだ場所" />
{/if}
```

### 自分のコードで Leaflet を使う

Leaflet 1.9 はサーバーで動きません。コンポーネントに `import L from 'leaflet'` と書くと、サーバーで描画するページがエラー 500 になります。このパッケージのコンポーネントだけなら、この import は要りません。アイコンはオプションのオブジェクトで、`crs` は名前で指定できます。プラグインや独自の操作ボタンなど、ここにコンポーネントがないものは、`onMount` の中で Leaflet を import して使います。

```svelte
<!-- Legend.svelte（MapContainer の中で使います） -->
<script>
  import { onMount } from 'svelte';
  import { useMap } from 'svelte-third-parties/leaflet';

  const map = useMap();
  let legend;

  onMount(() => {
    let control;
    let removed = false;
    import('leaflet').then(({ Control }) => {
      if (removed) return;
      control = new Control({ position: 'bottomleft' });
      control.onAdd = () => legend;
      control.addTo(map);
    });
    return () => {
      removed = true;
      control?.remove();
    };
  });
</script>

<div hidden>
  <p bind:this={legend}>緑は営業中の店</p>
</div>
```

`L` をあちこちで使うページでは、`+page.js` に `export const ssr = false;` と書いて、サーバーでの描画を止めます。すると通常の import が使え、`icon={new L.Icon({ … })}` のように Leaflet のオブジェクトもコンポーネントに渡せます。

### `react-leaflet` からの移行

| React                                                                       | Svelte                                                                                                                                                                        |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `import 'leaflet/dist/leaflet.css'`、`L.Icon.Default` を直すコード          | 不要です                                                                                                                                                                      |
| `dynamic(() => import('./Map'), { ssr: false })`                            | 不要です。自分のコードで Leaflet を import する場合は、[上の説明](#自分のコードで-leaflet-を使う)を見てください                                                               |
| `url="https://…/{z}/{x}/{y}.png"`                                           | script の中の文字列にして `{url}` で渡します                                                                                                                                  |
| `MapContainer` と `Pane` の `className`                                     | `class`。ほかのコンポーネントのオプション `className` はそのままです                                                                                                          |
| `style={{ height: 400 }}`                                                   | `style="height: 400px"`                                                                                                                                                       |
| `ref`                                                                       | `bind:map`、`bind:marker`、`bind:popup` など。`bind:circleMarker`、`bind:geoJSON`、`bind:svgOverlay` のように、名前はコンポーネントと同じです。変数は `$state.raw()` にします |
| 最初の位置だけを決める `center`、`zoom`、`bounds`                           | あとからの変更にも地図が従います。動かしたくなければ定数を渡します                                                                                                            |
| `icon={new L.Icon({ … })}`、`icon={L.divIcon({ html: renderToString(…) })}` | `icon={{ … }}`、`icon` という名前のスニペット                                                                                                                                 |
| 地図はすぐに作られます                                                      | 画面に近づくと作られます。すぐに作るには `loading="eager"` を使います                                                                                                         |
| ハンドラーが変わる `useMapEvents`                                           | 最初に渡したハンドラーを使い続けます。ハンドラーの中では、いつでも最新の state を読めます                                                                                     |
| `data` と一緒に変わる `key` を付けた `GeoJSON`                              | `key` は要りません。`data` と `style` の変化は、そのまま反映されます                                                                                                          |

## Google reCAPTCHA

`ReCAPTCHA` は、[reCAPTCHA](https://docs.cloud.google.com/recaptcha/docs/instrument-web-pages-with-checkbox) のチェック欄でフォームを保護します。チェック欄のない非表示型も使えます。名前と prop は [`react-google-recaptcha`](https://github.com/dozoisch/react-google-recaptcha) と同じです。点数で判定するキー（reCAPTCHA v3）を使う場合は、[点数で判定する場合](#点数で判定する場合)を見てください。

```svelte
<script>
  import { enhance } from '$app/forms';
  import { ReCAPTCHA } from 'svelte-third-parties/google-recaptcha';

  let recaptcha;
  let token = $state(null);
</script>

<form
  method="POST"
  use:enhance={() =>
    async ({ update }) => {
      await update();
      recaptcha?.reset();
      token = null;
    }}
>
  <input name="email" type="email" required />
  <ReCAPTCHA bind:this={recaptcha} sitekey="XYZ" enterprise onChange={(value) => (token = value)} />
  <button disabled={!token}>送信</button>
</form>
```

トークンは、`g-recaptcha-response` という名前でフォームに追加されます。トークンは、サーバーで確かめて初めて意味を持ちます。確かめられるのは 2 分以内に 1 回だけです。そのため、この例では返事を受け取るたびに `reset()` を呼んでいます。

```js
// +page.server.js
import { fail } from '@sveltejs/kit';
import { verifyReCaptchaToken } from 'svelte-third-parties/google-recaptcha/server';
import { GOOGLE_API_KEY, GOOGLE_PROJECT_ID } from '$app/env/private';

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const result = await verifyReCaptchaToken({
      projectId: GOOGLE_PROJECT_ID,
      apiKey: GOOGLE_API_KEY,
      siteKey: 'XYZ',
      token: data.get('g-recaptcha-response')
    });
    if (!result.ok) return fail(400, { captcha: false });
    // 確認できた訪問者だけがここに進む
  }
};
```

API キーはサーバーだけに置いてください。[`$app/env/private`](https://svelte.dev/docs/kit/environment-variables) は SvelteKit 3 の書き方で、2 つの変数を `src/env.ts` で宣言しておきます。SvelteKit 2 では `$env/static/private` から読み込みます。確認の回数が[月 10,000 回](https://docs.cloud.google.com/recaptcha/docs/faq)を超えると、Google の料金がかかります。関数のオプションと失敗の理由は、[サーバーでトークンを確かめる](#サーバーでトークンを確かめる)にまとめています。

Google のガイドは、新しいキーで Enterprise を使います。新しいキーには `enterprise` を付けてください。シークレットキーのある以前からのキーは、この prop なしでも使えます。その場合は、ほかの 3 つの代わりにシークレットキーを関数に渡してください。

```js
const result = await verifyReCaptchaToken({
  secretKey: RECAPTCHA_SECRET,
  token: data.get('g-recaptcha-response')
});
```

チェック欄は、画面に近づいたときに読み込まれます。場所は先に確保されるので、ページの表示はずれません。

### チェック欄を出さない場合

`size="invisible"` にすると、多くの訪問者にはバッジだけが見えます。Google が判断に迷ったときは、確認の画面が出ます。チェック欄用のキーは使えないので、非表示型のキーを別に用意します。[管理コンソール](https://www.google.com/recaptcha/admin/create)で「チャレンジ（v2）」を選び、続けて「非表示 reCAPTCHA バッジ」を選ぶと作れます。フォームを送信するときに `executeAsync()` を呼んでください。

```svelte
<form
  method="POST"
  use:enhance={async ({ formData, cancel }) => {
    try {
      formData.set('g-recaptcha-response', await recaptcha.executeAsync());
    } catch {
      cancel(); // 確認に失敗したことを訪問者に伝える
    }
  }}
>
  <input name="email" type="email" required />
  <button>送信</button>
  <ReCAPTCHA bind:this={recaptcha} sitekey="XYZ" enterprise size="invisible" />
</form>
```

- `executeAsync()` は、スクリプトがまだなければ読み込み、毎回新しいトークンを返します。確認に失敗したときと、コンポーネントがなくなったときはエラーになります。
- 訪問者が確認の画面を閉じても、Google はページに知らせません。そのため、待っている Promise は終わりません。待つ間もボタンは無効にしないでください。次に呼んだものが前の呼び出しと入れ替わり、前の呼び出しはエラーになります。
- スクリプトはハイドレーション中に読み込まれます。[`trigger`](#スクリプトの読み込みを遅らせる) で遅らせることもできます。ただし、Google は[訪問者の動きを長く見るほど正しく判定できます](https://developers.google.com/recaptcha/docs/loading)。
- ページに「This site is protected by reCAPTCHA.」と書けば、グローバル CSS の `.grecaptcha-badge { visibility: hidden }` でバッジを隠せます。

### 点数で判定する場合

点数で判定するキーを使うと、訪問者の操作は止まりません。サーバーが 0.0（ボットに近い）から 1.0 までの点数を受け取り、どう扱うかを決めます。名前と prop は [`react-google-recaptcha-v3`](https://github.com/t49tran/react-google-recaptcha-v3) と同じです。Google はすべてのページを見られるほど正しく判定できるので、プロバイダーは一番外側のレイアウトに置いてください。

```svelte
<!-- +layout.svelte -->
<script>
  import { GoogleReCaptchaProvider } from 'svelte-third-parties/google-recaptcha';

  let { children } = $props();
</script>

<GoogleReCaptchaProvider reCaptchaKey="XYZ" useEnterprise>
  {@render children()}
</GoogleReCaptchaProvider>
```

フォームを送信するときに、操作の名前を付けてトークンを受け取ります。

```svelte
<!-- +page.svelte -->
<script>
  import { enhance } from '$app/forms';
  import { useGoogleReCaptcha } from 'svelte-third-parties/google-recaptcha';

  const { executeRecaptcha } = useGoogleReCaptcha();
</script>

<form
  method="POST"
  use:enhance={async ({ formData, cancel }) => {
    try {
      formData.set('g-recaptcha-response', await executeRecaptcha('signup'));
    } catch {
      cancel(); // 確認に失敗したことを訪問者に伝える
    }
  }}
>
  <input name="email" type="email" required />
  <button>送信</button>
</form>
```

サーバーのコードは、チェック欄のものにオプションを 2 つ足します。Google は、操作の名前や点数に関係なくトークンを有効と答えるので、どちらも省かないでください。

```js
const result = await verifyReCaptchaToken({
  projectId: GOOGLE_PROJECT_ID,
  apiKey: GOOGLE_API_KEY,
  siteKey: 'XYZ',
  token: data.get('g-recaptcha-response'),
  expectedAction: 'signup',
  minScore: 0.5
});
```

0.5 は、Google が最初の値として勧めている点数です。点数に応じて扱いを変えたいときは、`minScore` を省いて `result.data.riskAnalysis.score` を読みます。以前からのキーでは `result.data.score` です。

- `executeRecaptcha()` は、スクリプトがまだなければ読み込みます。読み込みに失敗したとき、キーが認められないとき、トークンが空のとき、プロバイダーがなくなったときはエラーになります。
- reCAPTCHA の一部だけがブロックされると、Google の返事に 40 秒かかることがあります。そのときに届くトークンは無効です。
- [バッジを隠す](#チェック欄を出さない場合)ときの決まりは同じです。

### `ReCAPTCHA`

| Prop              | 型                                          | 説明                                                                                                                                                                                                                                         |
| ----------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sitekey`         | `string`                                    | 必須。公開してよいサイトキー。チェック欄用のキーを使います。`size="invisible"` のときは[非表示型](#チェック欄を出さない場合)のキーを使います。点数で判定する型のキーには、[`GoogleReCaptchaProvider`](#点数で判定する場合)を使ってください。 |
| `onChange`        | `(token: string \| null) => void`           | トークンを受け取ります。期限が切れたときと、prop の変更で表示を作り直したときは `null` を受け取ります。                                                                                                                                      |
| `onExpired`       | `() => void`                                | `onChange(null)` の代わりに呼ばれます。                                                                                                                                                                                                      |
| `onErrored`       | `(error: Error) => void`                    | コンテンツブロッカーなどで読み込みに失敗したとき、Google に接続できないとき、キーが認められないときに呼ばれます。                                                                                                                            |
| `size`            | `'normal' \| 'compact' \| 'invisible'`      | 既定値は `normal`。                                                                                                                                                                                                                          |
| `theme`           | `'light' \| 'dark'`                         | 既定値は `light`。                                                                                                                                                                                                                           |
| `badge`           | `'bottomright' \| 'bottomleft' \| 'inline'` | 非表示型のバッジの位置。既定値は `bottomright`。                                                                                                                                                                                             |
| `hl`              | `string`                                    | [言語コード](https://docs.cloud.google.com/recaptcha/docs/language)。指定しなければ、Google がブラウザの言語を使います。                                                                                                                     |
| `action`          | `string`                                    | [操作の名前](https://docs.cloud.google.com/recaptcha/docs/actions-website)。Google のレポートで使われます。                                                                                                                                  |
| `tabindex`        | `number`                                    | チェック欄と確認の画面の `tabindex`。                                                                                                                                                                                                        |
| `isolated`        | `boolean`                                   | ページにあるほかの reCAPTCHA と分けて扱います。                                                                                                                                                                                              |
| `enterprise`      | `boolean`                                   | reCAPTCHA Enterprise を使います。アプリ全体で同じ値にしてください。                                                                                                                                                                          |
| `useRecaptchaNet` | `boolean`                                   | `google.com` に接続できない訪問者のために、`recaptcha.net` から読み込みます。                                                                                                                                                                |
| `trigger`         | `'idle' \| 'interaction'`                   | 非表示型のスクリプトを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。                                                                                                                          |
| `nonce`           | `string`                                    | script 要素に付ける nonce。                                                                                                                                                                                                                  |

`class` など、そのほかの属性は外側の要素に渡されます。

`bind:this` で受け取ると、`executeAsync()`、`execute()`、`reset()`、`getValue()`、`getWidgetId()` を呼べます。`execute()` の結果は `onChange` だけに届きます。`getValue()` は、チェック欄ができるまで `null` を返します。

### `GoogleReCaptchaProvider`

| Prop              | 型                          | 説明                                                                                                                                                                     |
| ----------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `reCaptchaKey`    | `string`                    | 必須。公開してよいサイトキー。点数で判定する型のキーを使います。                                                                                                         |
| `useEnterprise`   | `boolean`                   | reCAPTCHA Enterprise を使います。`ReCAPTCHA` の `enterprise` も含めて、アプリ全体で同じ値にしてください。                                                                |
| `useRecaptchaNet` | `boolean`                   | `google.com` に接続できない訪問者のために、`recaptcha.net` から読み込みます。                                                                                            |
| `language`        | `string`                    | [言語コード](https://docs.cloud.google.com/recaptcha/docs/language)。指定しなければ、Google がブラウザの言語を使います。                                                 |
| `container`       | `{ element?, parameters? }` | `element` に要素かその `id` を渡すと、バッジが画面の隅ではなくその中に出ます。`parameters` には `badge`、`theme`、`tabindex` を渡せます。                                |
| `scriptProps`     | `{ nonce?: string }`        | script 要素に付ける nonce。                                                                                                                                              |
| `trigger`         | `'idle' \| 'interaction'`   | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。`executeRecaptcha()` を呼ぶと、待たずに読み込みます。 |

`useGoogleReCaptcha()` は `executeRecaptcha(action)` を返します。プロバイダーの中にあるコンポーネントの初期化中に呼んでください。

`GoogleReCaptcha` は、表示されたときにトークンを受け取ります。

| Prop               | 型                                    | 説明                                                                                                                 |
| ------------------ | ------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `onVerify`         | `(token: string) => void`             | 必須。トークンを受け取ります。                                                                                       |
| `onError`          | `(error: Error) => void`              | トークンを受け取れなかったときに呼ばれます。                                                                         |
| `action`           | `string`                              | [操作の名前](https://docs.cloud.google.com/recaptcha/docs/actions-website)。変えると、新しいトークンを受け取ります。 |
| `refreshReCaptcha` | `boolean \| string \| number \| null` | 値は何でもかまいません。変えると、新しいトークンを受け取ります。                                                     |

### `react-google-recaptcha` からの移行

| React                                                               | Svelte                                                              |
| ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `import ReCAPTCHA from 'react-google-recaptcha'`                    | `import { ReCAPTCHA } from 'svelte-third-parties/google-recaptcha'` |
| `ref={recaptchaRef}` と `recaptchaRef.current.executeAsync()`       | `bind:this={recaptcha}` と `recaptcha.executeAsync()`               |
| `window.recaptchaOptions = { enterprise, useRecaptchaNet, nonce }`  | `enterprise`、`useRecaptchaNet`、`nonce` の各 prop                  |
| `className`                                                         | `class`                                                             |
| 次の `executeAsync()` の前の `reset()`                              | 不要                                                                |
| `type`、`stoken`、`grecaptcha`、`asyncScriptOnLoad`、`forceReset()` | ありません                                                          |

### `react-google-recaptcha-v3` からの移行

| React                                                                      | Svelte                                                       |
| -------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `import { … } from 'react-google-recaptcha-v3'`                            | `import { … } from 'svelte-third-parties/google-recaptcha'`  |
| `if (!executeRecaptcha) return`                                            | 不要。関数は最初からあり、スクリプトの読み込みを待ちます     |
| `onVerify` を包む `useCallback`                                            | 不要。関数が変わっても、トークンは取り直しません             |
| `withGoogleReCaptcha`、`GoogleReCaptchaConsumer`、`GoogleReCaptchaContext` | `useGoogleReCaptcha()`                                       |
| `container.parameters` のコールバック                                      | `executeRecaptcha()` の Promise                              |
| `scriptProps` の `async`、`defer`、`appendTo`、`id`、`onLoadCallbackName`  | ありません。スクリプトがページの表示を止めることはありません |

## hCaptcha

`HCaptcha` は、[hCaptcha](https://www.hcaptcha.com) のチェック欄でフォームを保護します。チェック欄のない非表示型も使えます。名前と prop は [`@hcaptcha/react-hcaptcha`](https://github.com/hCaptcha/react-hcaptcha) と同じです。

```svelte
<script>
  import { enhance } from '$app/forms';
  import { HCaptcha } from 'svelte-third-parties/hcaptcha';

  let hcaptcha;
  let token = $state('');
</script>

<form
  method="POST"
  use:enhance={() =>
    async ({ update }) => {
      await update();
      hcaptcha?.resetCaptcha();
      token = '';
    }}
>
  <input name="email" type="email" required />
  <HCaptcha
    bind:this={hcaptcha}
    sitekey="XYZ"
    onVerify={(value) => (token = value)}
    onExpire={() => (token = '')}
    onError={() => (token = '')}
  />
  <button disabled={!token}>送信</button>
</form>
```

トークンは、`h-captcha-response` という名前でフォームに追加されます。トークンは、サーバーで確かめて初めて意味を持ちます。確かめられるのは 2 分以内に 1 回だけです。そのため、この例では返事を受け取るたびに `resetCaptcha()` を呼んでいます。

```js
// +page.server.js
import { fail } from '@sveltejs/kit';
import { verifyHCaptchaToken } from 'svelte-third-parties/hcaptcha/server';
import { HCAPTCHA_SECRET } from '$app/env/private';

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const result = await verifyHCaptchaToken({
      secretKey: HCAPTCHA_SECRET,
      sitekey: 'XYZ',
      token: data.get('h-captcha-response')
    });
    if (!result.ok) return fail(400, { captcha: false });
    // 確認できた訪問者だけがここに進む
  }
};
```

シークレットキーはサーバーだけに置いてください。[`$app/env/private`](https://svelte.dev/docs/kit/environment-variables) は SvelteKit 3 の書き方で、変数を `src/env.ts` で宣言しておきます。SvelteKit 2 では `$env/static/private` から読み込みます。関数のオプションと失敗の理由は、[サーバーでトークンを確かめる](#サーバーでトークンを確かめる)にまとめています。

hCaptcha は、[`localhost` では自分のキーを受け付けません](https://docs.hcaptcha.com/#local-development)。開発中は、テスト用のサイトキー `10000000-ffff-ffff-ffff-000000000001` とシークレットキー `0x0000000000000000000000000000000000000000` を使ってください。このキーは確認の画面を出さずにトークンを返すので、フォームは保護されません。

チェック欄は、画面に近づいたときに読み込まれます。場所は先に確保されるので、ページの表示はずれません。

### hCaptcha のチェック欄を出さない場合

`size="invisible"` にすると、hCaptcha が必要と判断したときだけ確認の画面が出ます。フォームを送信するときに `execute({ async: true })` を呼んでください。

```svelte
<form
  method="POST"
  use:enhance={async ({ formData, cancel }) => {
    try {
      const { response } = await hcaptcha.execute({ async: true });
      formData.set('h-captcha-response', response);
    } catch {
      cancel(); // 確認に失敗したことを訪問者に伝える
    }
  }}
>
  <input name="email" type="email" required />
  <button>送信</button>
  <HCaptcha bind:this={hcaptcha} sitekey="XYZ" size="invisible" />
</form>
```

- `execute()` は、スクリプトがまだなければ読み込み、毎回新しいトークンを返します。確認に失敗したとき、訪問者が確認の画面を閉じたとき（`challenge-closed`）、次の呼び出しと入れ替わったとき、コンポーネントがなくなったときはエラーになります。
- スクリプトはハイドレーション中に読み込まれます。[`trigger`](#スクリプトの読み込みを遅らせる) で遅らせることもできます。
- hCaptcha は、保護に使っていることを[ページに書く](https://docs.hcaptcha.com/invisible)よう求めています。プライバシーポリシーと利用規約へのリンクも必要です。
- hCaptcha の一部だけがブロックされると、ページには何も知らされず、待っている Promise は終わりません。

別のコンポーネントからトークンを受け取るには、`HCaptchaProvider` で全体を囲みます。

```svelte
<!-- +layout.svelte -->
<script>
  import { HCaptchaProvider } from 'svelte-third-parties/hcaptcha';

  let { children } = $props();
</script>

<HCaptchaProvider sitekey="XYZ" size="invisible">
  {@render children()}
</HCaptchaProvider>
```

```svelte
<!-- Send.svelte -->
<script>
  import { useHCaptcha } from 'svelte-third-parties/hcaptcha';

  const captcha = useHCaptcha();

  async function send() {
    const token = await captcha.executeInstance();
    if (token) {
      // サーバーに送る
    }
  }
</script>

<button onclick={send}>送信</button>
{#if captcha.error}<p>もう一度お試しください。</p>{/if}
```

### `HCaptcha`

| Prop                                 | 型                                      | 説明                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sitekey`                            | `string`                                | 必須。公開してよいサイトキー。                                                                                                                                                                                                                                                                                                        |
| `onVerify`                           | `(token: string, ekey: string) => void` | トークンと、確認ごとの ID を受け取ります。                                                                                                                                                                                                                                                                                            |
| `onExpire`                           | `() => void`                            | トークンの期限が切れたときと、prop の変更で表示を作り直してトークンが消えたときに呼ばれます。                                                                                                                                                                                                                                         |
| `onError`                            | `(error: string) => void`               | [hCaptcha のエラーコード](https://docs.hcaptcha.com/configuration#error-codes)を受け取ります。コンテンツブロッカーなどで読み込みに失敗したときは `script-error`、`sitekey` の形式が違うなど、hCaptcha が prop を受け付けないときは `invalid-configuration` です。                                                                     |
| `size`                               | `'normal' \| 'compact' \| 'invisible'`  | 既定値は `normal`。                                                                                                                                                                                                                                                                                                                   |
| `theme`                              | `'light' \| 'dark' \| 'contrast'`       | 既定値は `light`。                                                                                                                                                                                                                                                                                                                    |
| `languageOverride`                   | `string`                                | [言語コード](https://docs.hcaptcha.com/languages)。指定しなければ、hCaptcha がブラウザの言語を使います。                                                                                                                                                                                                                              |
| `tabindex`                           | `number`                                | チェック欄と確認の画面の `tabindex`。                                                                                                                                                                                                                                                                                                 |
| `challenge-container`                | `string \| HTMLElement`                 | 確認の画面をポップアップではなく中に表示する要素か、その `id`。                                                                                                                                                                                                                                                                       |
| `onLoad`                             | `() => void`                            | hCaptcha の読み込みと表示が終わったときに、1 回だけ呼ばれます。                                                                                                                                                                                                                                                                       |
| `onReady`                            | `() => void`                            | 表示を作るたびに呼ばれます。                                                                                                                                                                                                                                                                                                          |
| `onOpen`、`onClose`、`onChalExpired` | `() => void`                            | 確認の画面が開いたとき、訪問者が閉じたとき、時間内に答えなかったときに呼ばれます。                                                                                                                                                                                                                                                    |
| `reCaptchaCompat`                    | `boolean`                               | `window.grecaptcha` を hCaptcha のものに置き換え、トークンを `g-recaptcha-response` という名前でも追加します。そのページでは、新しい reCAPTCHA が表示されなくなります。アプリ全体で同じ値にしてください。ページが自分で hCaptcha のスクリプトを読み込む場合は、そちらの指定が使われるので、同じ設定にしてください。既定値は `false`。 |
| `trigger`                            | `'idle' \| 'interaction'`               | 非表示型のスクリプトを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。`execute()` を呼ぶと、待たずに読み込みます。                                                                                                                                                                       |
| `nonce`                              | `string`                                | script 要素に付ける nonce。                                                                                                                                                                                                                                                                                                           |

`class` など、そのほかの属性は外側の要素に渡されます。

`bind:this` で受け取ると、`execute()`、`resetCaptcha()`、`getResponse()`、`getRespKey()`、`isReady()`、`close()`、`setData()` を呼べます。`async: true` を付けない `execute()` の結果は、`onVerify` だけに届きます。`setData()` と、`execute()` の `rqdata` は hCaptcha Enterprise 用です。

### `HCaptchaProvider`

[`HCaptcha`](#hcaptcha-1) と同じ `sitekey`、`size`、`theme`、`languageOverride`、`reCaptchaCompat`、`trigger`、`nonce` のほかに、次の prop があります。

| Prop       | 型                        | 説明                                                                                       |
| ---------- | ------------------------- | ------------------------------------------------------------------------------------------ |
| `onVerify` | `(token: string) => void` | トークンを受け取ります。                                                                   |
| `onError`  | `(error: string) => void` | トークンを受け取れなかった理由を受け取ります。訪問者が確認の画面を閉じたときも呼ばれます。 |
| `rqdata`   | `string`                  | hCaptcha Enterprise 用のデータ。                                                           |

`useHCaptcha()` は、プロバイダーの中にあるコンポーネントの初期化中に呼んでください。次のオブジェクトを返します。

| プロパティ                     | 説明                                                                                                      |
| ------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `executeInstance({ rqdata }?)` | 新しいトークンを返します。受け取れなかったときは `undefined` です。スクリプトがまだなければ読み込みます。 |
| `resetInstance()`              | トークンを消します。                                                                                      |
| `token`                        | トークン。なければ `null`。                                                                               |
| `error`                        | 最後に失敗した理由。なければ `null`。                                                                     |
| `ready`                        | 表示の準備が終わっているか。                                                                              |
| `sitekey`                      | サイトキー。                                                                                              |

`token`、`error`、`ready` はオブジェクトから読んでください。分割代入で取り出すと、値が変わっても反映されません。

### `@hcaptcha/react-hcaptcha` からの移行

| React                                                                                                                            | Svelte                                                                                                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `import HCaptcha from '@hcaptcha/react-hcaptcha'`                                                                                | `import { HCaptcha } from 'svelte-third-parties/hcaptcha'`                                                                                                                                   |
| `ref={captchaRef}` と `captchaRef.current.execute()`                                                                             | `bind:this={hcaptcha}` と `hcaptcha.execute()`                                                                                                                                               |
| `reCaptchaCompat` を指定せず、サーバーで `g-recaptcha-response` を読むか、hCaptcha を `window.grecaptcha` として使うコード       | すべての `HCaptcha` に `reCaptchaCompat={true}`。既定値が `false` のため。この指定が入力するのは、フォームの欄です。送信処理でトークンを自分で入れる場合は、サーバーが読む名前にしてください |
| `disabled={!ready}` と `const { ready, token } = useHCaptcha()`                                                                  | `const captcha = useHCaptcha()` の `captcha.token`。`ready` を待つ必要はありません                                                                                                           |
| `removeCaptcha()` と `renderCaptcha()`                                                                                           | コンポーネントを囲む `{#if}`                                                                                                                                                                 |
| `loadAsync`、`scriptLocation`、`cleanup`、`sentry`、`userJourneys`                                                               | 不要                                                                                                                                                                                         |
| テーマのオブジェクトと `custom`、`endpoint`、`apihost`、`assethost`、`imghost`、`reportapi`、`host`、`scriptSource`、`secureApi` | ありません                                                                                                                                                                                   |

## Cloudflare Turnstile

`Turnstile` は、[Cloudflare Turnstile](https://www.cloudflare.com/application-services/products/turnstile/) でフォームを保護します。訪問者に操作を求めることはほとんどありません。名前と prop は [`@marsidev/react-turnstile`](https://github.com/marsidev/react-turnstile) と同じです。

```svelte
<script>
  import { enhance } from '$app/forms';
  import { Turnstile } from 'svelte-third-parties/turnstile';

  let turnstile;
  let token = $state('');
</script>

<form
  method="POST"
  use:enhance={() =>
    async ({ update }) => {
      await update();
      turnstile?.reset();
      token = '';
    }}
>
  <input name="email" type="email" required />
  <Turnstile
    bind:this={turnstile}
    siteKey="XYZ"
    onSuccess={(value) => (token = value)}
    onExpire={() => (token = '')}
    onError={() => (token = '')}
  />
  <button disabled={!token}>送信</button>
</form>
```

トークンは、`cf-turnstile-response` という名前でフォームに追加されます。トークンは、サーバーで確かめて初めて意味を持ちます。確かめられるのは 5 分以内に 1 回だけです。そのため、この例では返事を受け取るたびに `reset()` を呼んでいます。

```js
// +page.server.js
import { fail } from '@sveltejs/kit';
import { verifyTurnstileToken } from 'svelte-third-parties/turnstile/server';
import { TURNSTILE_SECRET } from '$app/env/private';

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const result = await verifyTurnstileToken({
      secretKey: TURNSTILE_SECRET,
      token: data.get('cf-turnstile-response')
    });
    if (!result.ok) return fail(400, { captcha: false });
    // 確認できた訪問者だけがここに進む
  }
};
```

シークレットキーはサーバーだけに置いてください。[`$app/env/private`](https://svelte.dev/docs/kit/environment-variables) は SvelteKit 3 の書き方で、変数を `src/env.ts` で宣言しておきます。SvelteKit 2 では `$env/static/private` から読み込みます。関数のオプションと失敗の理由は、[サーバーでトークンを確かめる](#サーバーでトークンを確かめる)にまとめています。

開発中は、[Cloudflare のテスト用キー](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)を使ってください。`localhost` でも動きます。サイトキー `1x00000000000000000000AA` とシークレットキー `1x0000000000000000000000000000000AA` の組み合わせは必ず成功するので、フォームは保護されません。テスト用キーの返事には操作の名前がなく、ホスト名は `example.com` になるので、`expectedAction` と `allowedHostnames` は省いてください。

ウィジェットは、画面に近づいたときに読み込まれます。場所は先に確保されるので、ページの表示はずれません。

### Turnstile のウィジェットを出さない場合

`execution: 'execute'` にすると、フォームを送信するときなど、呼び出したときに確認が始まります。`appearance: 'interaction-only'` は、訪問者の操作が必要なときだけウィジェットを出します。非表示型のサイトキーでは、代わりに `size: 'invisible'` を指定してください。

```svelte
<form
  method="POST"
  use:enhance={async ({ formData, cancel }) => {
    try {
      turnstile.execute();
      formData.set('cf-turnstile-response', await turnstile.getResponsePromise());
    } catch {
      cancel(); // 確認に失敗したことを訪問者に伝える
    }
  }}
>
  <input name="email" type="email" required />
  <button>送信</button>
  <Turnstile bind:this={turnstile} siteKey="XYZ" options={{ execution: 'execute', appearance: 'interaction-only' }} />
</form>
```

- `execute()` は、スクリプトがまだなければ読み込みます。トークンは呼ぶたびに新しくなります。答えを待っている間にもう一度呼ぶと、前の呼び出しは `turnstile-replaced` のエラーになります。`reset()` を呼ぶと `turnstile-reset` のエラーになります。
- `getResponsePromise()` は、30 秒たってもトークンがないとき、スクリプトを読み込めなかったとき、コンポーネントがなくなったときにエラーになります。それまでの間、失敗した確認は Cloudflare が繰り返します。`retry: 'never'` を指定すると、失敗した時点でエラーになります。
- スクリプトはハイドレーション中に読み込まれます。[`trigger`](#スクリプトの読み込みを遅らせる) で遅らせることもできます。

`execution: 'execute'` を付けない場合、確認はページの読み込み時に始まります。トークンは、ウィジェットを出す場合と同じように使ってください。

### `Turnstile`

| Prop                                        | 型                                                       | 説明                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `siteKey`                                   | `string`                                                 | 必須。公開してよいサイトキー。                                                                                                                                                                                                                                                                                |
| `options`                                   | `TurnstileOptions`                                       | 次の表を見てください。                                                                                                                                                                                                                                                                                        |
| `onSuccess`                                 | `(token: string, preClearanceObtained: boolean) => void` | トークンを受け取ります。                                                                                                                                                                                                                                                                                      |
| `onExpire`                                  | `() => void`                                             | トークンの期限が切れたときと、設定の変更で表示を作り直してトークンが消えたときに呼ばれます。                                                                                                                                                                                                                  |
| `onError`                                   | `(error: string) => void`                                | [Cloudflare のエラーコード](https://developers.cloudflare.com/turnstile/troubleshooting/client-side-errors/error-codes/)を受け取ります。コンテンツブロッカーなどで読み込みに失敗したときは `script-error`、Cloudflare が設定を受け付けないときはその説明です。`true` を返すと、コードはコンソールに出ません。 |
| `onTimeout`                                 | `() => void`                                             | 訪問者が時間内に答えなかったときに呼ばれます。                                                                                                                                                                                                                                                                |
| `onBeforeInteractive`、`onAfterInteractive` | `() => void`                                             | 訪問者の操作が必要になる前と、操作が終わった後に呼ばれます。                                                                                                                                                                                                                                                  |
| `onUnsupported`                             | `() => void`                                             | Turnstile がブラウザに対応していないときに呼ばれます。                                                                                                                                                                                                                                                        |
| `onWidgetLoad`                              | `(id: string) => void`                                   | 表示を作るたびに呼ばれます。                                                                                                                                                                                                                                                                                  |
| `trigger`                                   | `'idle' \| 'interaction'`                                | 見えないウィジェットのスクリプトを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。`execute()` を呼ぶと、待たずに読み込みます。                                                                                                                                   |
| `nonce`                                     | `string`                                                 | script 要素に付ける nonce。                                                                                                                                                                                                                                                                                   |

`class` など、そのほかの属性は外側の要素に渡されます。

`options` には、[Cloudflare の設定](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/)をキャメルケースで書きます。

| 設定                                                                     | 説明                                                                                                                                   |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `size`                                                                   | `normal`、`flexible`（横幅いっぱい）、`compact`、`invisible`。既定値は `normal`。                                                      |
| `theme`                                                                  | `auto`、`light`、`dark`。既定値は `auto`。                                                                                             |
| `language`                                                               | [言語コード](https://developers.cloudflare.com/turnstile/reference/supported-languages/)。指定しなければ、ブラウザの言語が使われます。 |
| `appearance`                                                             | `always`、`interaction-only`、`execute`。既定値は `always`。                                                                           |
| `execution`                                                              | `render`、`execute`。`execute` だけを指定すると、待っている間もウィジェットが見えます。既定値は `render`。                             |
| `action`、`cData`                                                        | 確認の結果と一緒にサーバーへ返される文字列。                                                                                           |
| `responseField`、`responseFieldName`                                     | トークンをフォームに追加するかどうかと、その名前。                                                                                     |
| `refreshExpired`、`refreshTimeout`                                       | トークンの期限が切れたときと、確認に答えがなかったときの動作。`auto`、`manual`、`never`。                                              |
| `retry`、`retryInterval`                                                 | `auto` か `never` と、やり直すまでのミリ秒。                                                                                           |
| `tabIndex`、`feedbackEnabled`、`offlabelShowPrivacy`、`offlabelShowHelp` | Cloudflare の説明のとおりです。                                                                                                        |

`bind:this` で受け取ると、`execute()`、`reset()`、`getResponse()`、`getResponsePromise(timeout)`、`isExpired()` を呼べます。

### `@marsidev/react-turnstile` からの移行

| React                                                                                  | Svelte                                                                                                                                  |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `import { Turnstile } from '@marsidev/react-turnstile'`                                | `import { Turnstile } from 'svelte-third-parties/turnstile'`                                                                            |
| `ref={ref}` と `ref.current?.reset()`                                                  | `bind:this={turnstile}` と `turnstile?.reset()`                                                                                         |
| `import { verifyTurnstileToken } from '@marsidev/react-turnstile/server'`              | `import { verifyTurnstileToken } from 'svelte-third-parties/turnstile/server'`。`http-error` でも Cloudflare のエラーコードが分かります |
| `scriptOptions={{ nonce }}`                                                            | `nonce`                                                                                                                                 |
| `scriptOptions={{ onError }}`                                                          | `onError`。`script-error` を受け取ります                                                                                                |
| `getResponsePromise(timeout, retry)`                                                   | `getResponsePromise(timeout)`。確かめる間隔の指定は不要                                                                                 |
| `remove()` と `render()`                                                               | コンポーネントを囲む `{#if}`                                                                                                            |
| `injectScript`、`onLoadScript`、`rerenderOnCallbackChange`、そのほかの `scriptOptions` | 不要                                                                                                                                    |
| `as`、`scriptOptions.region`                                                           | ありません。知らない prop は要素の属性になるので、消してください                                                                        |
| `verifyTurnstileToken` の `region` と、`/server` の定数とエラーコードの型              | ありません。`region` を渡すと、誰も通れなくなります                                                                                     |

## サーバーでトークンを確かめる

`ReCAPTCHA`、`HCaptcha`、`Turnstile` は、訪問者にトークンを渡すだけです。そのトークンが本物かどうかは、次の関数でサービスに問い合わせます。

| 関数                   | import 元                                      | キー                                                                       |
| ---------------------- | ---------------------------------------------- | -------------------------------------------------------------------------- |
| `verifyReCaptchaToken` | `svelte-third-parties/google-recaptcha/server` | `projectId`、`apiKey`、`siteKey`。以前からのキーでは、代わりに `secretKey` |
| `verifyHCaptchaToken`  | `svelte-third-parties/hcaptcha/server`         | `secretKey`                                                                |
| `verifyTurnstileToken` | `svelte-third-parties/turnstile/server`        | `secretKey`                                                                |

関数は、実際の処理をするフォームアクションやエンドポイントの中で呼んでください。確認だけのエンドポイントを別に作ると、ボットはそこを通らずに済みます。SvelteKit は必須ではなく、`fetch` の使えるサーバーなら動きます。

この関数は例外を投げません。サービスが認めたときの結果は `{ ok: true, data }` で、`data` はサービスの返事です。サービスにつながらない場合も含め、それ以外は `{ ok: false, reason, errorCodes }` になります。

| `reason`                                                                               | 意味                                                                                                                                                                                                    |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `invalid-token`                                                                        | フォームにトークンがありません。                                                                                                                                                                        |
| `siteverify-rejected`                                                                  | 使用済みや期限切れなどの理由で、サービスがトークンを認めませんでした。理由は `errorCodes` にあります。hCaptcha と Google の以前からのキーでは、シークレットキーが間違っているときもこの理由になります。 |
| `action-mismatch`、`hostname-mismatch`、`cdata-mismatch`、`token-expired`、`low-score` | トークンは本物ですが、指定した条件に合いません。                                                                                                                                                        |
| `invalid-secret`                                                                       | キーがありません。環境変数を設定し忘れたときなどに起こります。                                                                                                                                          |
| `invalid-options`                                                                      | オプションの値が正しくないか、そのオプションがありません。名前は `errorCodes` にあります。                                                                                                              |
| `http-error`                                                                           | サービスがエラーを返しました。番号は `httpStatus` にあります。Turnstile と Google の新しいキーでは、キーの間違いもこの形で届き、`errorCodes` に説明が入ります。                                         |
| `timeout`、`network-error`、`invalid-response`、`aborted`                              | 使える返事がありませんでした。                                                                                                                                                                          |

キーが間違っていると、誰も通れなくなります。気付けるように、理由をログに残してください。

```js
if (!result.ok) {
  console.error(result.reason, result.errorCodes);
  return fail(400, { captcha: false });
}
```

| オプション         | 対象                 | 説明                                                                                                                                                |
| ------------------ | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `token`            | すべて               | 必須。フォームの値です。`data.get()` の結果をそのまま渡します。                                                                                     |
| `remoteIp`         | すべて               | 訪問者の IP アドレス。hCaptcha が指定を勧めています。SvelteKit では `getClientAddress()` です。訪問者が自分で書けるヘッダーから取らないでください。 |
| `timeoutMs`        | すべて               | サービスの返事を待つ時間。既定値は `10000` です。                                                                                                   |
| `signal`、`fetch`  | すべて               | `AbortSignal` と、グローバルの `fetch` の代わりに使う関数。                                                                                         |
| `expectedAction`   | reCAPTCHA、Turnstile | ウィジェットの `action` や、`executeRecaptcha('signup')` に渡した名前。別のフォームで受け取ったトークンは通らなくなります。                         |
| `allowedHostnames` | reCAPTCHA、Turnstile | `['example.com', 'www.example.com']` のような、サイトのホスト名。キーの側でホスト名を制限していないときだけ必要です。                               |
| `minScore`         | reCAPTCHA            | 通してよい最低の点数。0 から 1 の値です。省くと、点数は判定に使われません。                                                                         |
| `sitekey`          | hCaptcha             | ウィジェットのキー。省くと、同じアカウントのもっと簡単なウィジェットで受け取ったトークンも通ります。                                                |
| `expectedCdata`    | Turnstile            | ウィジェットの `cData`。                                                                                                                            |
| `maxAgeSeconds`    | Turnstile            | これより古いトークンを通しません。Cloudflare が受け付けるのは 5 分以内のものです。                                                                  |
| `idempotencyKey`   | Turnstile            | UUID。同じトークンと同じ UUID でもう一度呼ぶと、同じ結果が返ります。                                                                                |

## Google ログイン

`GoogleLogin` は、[Google でログイン](https://developers.google.com/identity/gsi/web/guides/overview?hl=ja)のボタンを表示します。[One Tap](#one-tap) を使うと、ボタンを押さなくてもログインを案内できます。[`useGoogleLogin`](#usegooglelogin) は、訪問者のデータへのアクセスを求めます。名前と prop は [`@react-oauth/google`](https://github.com/MomenSherif/react-oauth) と同じです。

[クライアント ID](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid?hl=ja) が必要です。公開してよい値です。サイトのオリジンを登録し、開発用には `http://localhost` と `http://localhost:5173` の両方を加えてください。

```svelte
<!-- src/routes/login/+page.svelte -->
<script>
  import { enhance } from '$app/forms';
  import { GoogleLogin, GoogleOAuthProvider } from 'svelte-third-parties/google-oauth';

  let form;

  function signIn({ credential }) {
    form.elements.credential.value = credential;
    form.requestSubmit();
  }
</script>

<GoogleOAuthProvider clientId="XYZ.apps.googleusercontent.com">
  <GoogleLogin onSuccess={signIn} />
</GoogleOAuthProvider>

<form method="POST" use:enhance bind:this={form}>
  <input type="hidden" name="credential" />
</form>
```

`credential` は ID トークンです。偽のトークンは誰でもサーバーに送れます。ログインさせる前に、必ずサーバーで確かめてください。次の例では [`google-auth-library`](https://www.npmjs.com/package/google-auth-library) を使っています。

```js
// src/routes/login/+page.server.js
import { fail, redirect } from '@sveltejs/kit';
import { OAuth2Client } from 'google-auth-library';

const google = new OAuth2Client();

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const ticket = await google
      .verifyIdToken({ idToken: String(data.get('credential')), audience: 'XYZ.apps.googleusercontent.com' })
      .catch(() => undefined);
    const visitor = ticket?.getPayload();
    if (!visitor) return fail(400, { google: false });
    // `visitor.sub` のアカウントを探すか作り、アプリのセッションを始める
    redirect(303, '/');
  }
};
```

アカウントは `sub` で見分けてください。メールアドレスは変わることがあります。トークンには `email`、`email_verified`、`name`、`picture` も入っています。

スクリプトは、ボタンが画面に近づいたときに読み込まれます。ボタンの場所は先に確保されるので、ページの表示はずれません。

### One Tap

`GoogleLogin` に `useOneTap` を付けると、One Tap も表示します。すべてのページに出すなど、ボタンなしで使うときは、プロバイダーの内側のコンポーネントで `useGoogleOneTapLogin` を呼びます。

```svelte
<script>
  import { useGoogleOneTapLogin } from 'svelte-third-parties/google-oauth';

  let { user, signIn } = $props();

  useGoogleOneTapLogin(() => ({ onSuccess: signIn, disabled: !!user }));
</script>
```

設定はオブジェクトでも渡せますが、ログイン後の `disabled` のような変化を反映するのは関数だけです。指定できるのは、`onSuccess`、`onError`、`promptMomentNotification`、`disabled` と、[Google の設定](#googlelogin)です。One Tap は、訪問者が Google にログインしているときだけ、ページの読み込みが終わってから出ます。訪問者が閉じると、しばらく出なくなります。ボタンも必ず用意してください。

`auto_select` を指定すると、以前にログインした訪問者は、何も押さずにログインできます。Chrome では 10 分に 1 回までです。このオプションを使うときは、ログアウトするときに `googleLogout()` を呼んでください。呼ばないと、また自動でログインしてしまいます。呼んだあとは、One Tap を一度押すとログインできます。戻り値は Promise なので、完了を待ってからページを離れてください。

### `GoogleLogin`

| Prop                       | 型                                                               | 説明                                                                                                                                                                                                                      |
| -------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onSuccess`                | `(response) => void`                                             | 必須。`credential`、`clientId`、[ログインの方法](https://developers.google.com/identity/gsi/web/reference/js-reference?hl=ja#select_by)を表す `select_by` を受け取ります。ボタンに `state` があれば、それも受け取ります。 |
| `onError`                  | `() => void`                                                     | Google の応答に `credential` がないときに呼ばれます。訪問者がウィンドウを閉じたことは、Google から通知されません。                                                                                                        |
| `useOneTap`                | `boolean`                                                        | One Tap も表示します。                                                                                                                                                                                                    |
| `promptMomentNotification` | `(notification) => void`                                         | [One Tap がどうなったか](https://developers.google.com/identity/gsi/web/reference/js-reference?hl=ja#PromptMomentNotification)を受け取ります。Chrome では、最大で 1 分ほど遅れて届きます。                                |
| `type`                     | `'standard' \| 'icon'`                                           | `icon` はロゴだけを表示します。既定値は `standard`。                                                                                                                                                                      |
| `theme`                    | `'outline' \| 'filled_blue' \| 'filled_black' \| 'outline_dark'` | 初期値は `outline` です。                                                                                                                                                                                                 |
| `size`                     | `'large' \| 'medium' \| 'small'`                                 | 高さは順に 40、32、20 ピクセルです。既定値は `large`。                                                                                                                                                                    |
| `text`                     | `'signin_with' \| 'signup_with' \| 'continue_with' \| 'signin'`  | ボタンの文言です。                                                                                                                                                                                                        |
| `shape`                    | `'rectangular' \| 'pill' \| 'circle' \| 'square'`                | `circle` と `square` は `icon` で使います。                                                                                                                                                                               |
| `logo_alignment`           | `'left' \| 'center'`                                             | ロゴの位置。                                                                                                                                                                                                              |
| `width`                    | `string \| number`                                               | ピクセル単位の幅。最大は 400 です。指定しなければ、外側の要素の幅に広がります。                                                                                                                                           |
| `locale`                   | `string`                                                         | 言語コード。既定値はプロバイダーの `locale`。                                                                                                                                                                             |
| `state`                    | `string`                                                         | `onSuccess` にそのまま返る文字列。                                                                                                                                                                                        |
| `click_listener`           | `() => void`                                                     | 押されるたびに呼ばれます。                                                                                                                                                                                                |
| `containerProps`           | `object`                                                         | `class` など、外側の要素の属性。                                                                                                                                                                                          |

そのほかの prop は、[Google の設定](https://developers.google.com/identity/gsi/web/reference/js-reference?hl=ja#IdConfiguration)と同じ名前です。主なものは次のとおりです。

| 設定                                         | 説明                                                                                                                                                            |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auto_select`                                | 何も押さずにログインできるようにします。[One Tap](#one-tap) を見てください。                                                                                    |
| `cancel_on_tap_outside`                      | `false` にすると、外側を押しても One Tap が閉じません。                                                                                                         |
| `context`                                    | One Tap の見出し。`signin`、`signup`、`use`。                                                                                                                   |
| `hd`                                         | Google Workspace のドメイン。Google が候補に出すアカウントを絞るだけなので、サーバーでもトークンの `hd` を確かめてください。                                    |
| `login_hint`                                 | 訪問者のメールアドレス。アカウントの選択を省けます。                                                                                                            |
| `nonce`                                      | サーバーで作ったランダムな文字列。トークンに入って返ります。Content Security Policy の nonce とは別のものです。                                                 |
| `use_fedcm_for_button`、`button_auto_select` | アカウントの選択を、ウィンドウの代わりに Chrome の画面で行います。                                                                                              |
| `ux_mode`、`login_uri`                       | `redirect` にすると、ウィンドウの代わりに Google のページへ移り、Google がサーバーの `login_uri` に `credential` を送ります。詳しくは、この表の下で説明します。 |

`ux_mode="redirect"` では、`credential` が同じ名前の項目として `POST` で届くので、上の action でそのまま受け取れます。`onSuccess` は呼ばれません。使うには、次の 3 つも必要です。

- クライアント ID の「承認済みのリダイレクト URI」に、`login_uri` の完全なアドレスを追加します。Google に反映されるまで数分かかることがあります。
- SvelteKit に `csrf: { trustedOrigins: ['https://accounts.google.com'] }` を設定し、この送信を許可します。開発サーバーでは確認されません。`http://localhost` の `vite preview` では、設定しても拒否されます。HTTPS ではないページに対して、ブラウザが Google のオリジンを隠すためです。
- `g_csrf_token` という項目と、同じ名前の Cookie を比べます。値が違うときや、どちらかがないときは拒否します。この確認は [Google が求めているもの](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)です。

すべてのボタンと One Tap は、Google の初期設定を共有します。`login_uri` などの設定が異なる場合は、それぞれに初期設定を行います。そのとき Google がコンソールに警告を出しますが、無視してかまいません。

ログインと `useGoogleLogin` ではウィンドウが開きます。`Cross-Origin-Opener-Policy` が `same-origin` だと動かないので、`same-origin-allow-popups` を使ってください。

### `useGoogleLogin`

`useGoogleLogin` は、カレンダーなど、訪問者が Google に持つデータへのアクセスを求めます。ボタンは自分で用意し、プロバイダーの内側のコンポーネントで使います。

```svelte
<script>
  import { useGoogleLogin } from 'svelte-third-parties/google-oauth';

  let events = $state.raw([]);

  const login = useGoogleLogin({
    scope: 'https://www.googleapis.com/auth/calendar.readonly',
    onSuccess: async ({ access_token }) => {
      const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
        headers: { Authorization: `Bearer ${access_token}` }
      });
      events = (await response.json()).items;
    }
  });
</script>

<button onclick={() => login()}>カレンダーを表示</button>
```

`login` は、クリックの処理の中で直接呼んでください。そうしないと、ブラウザがウィンドウをブロックします。スクリプトはページの読み込みが終わってから読み込まれます。その前に押された場合は、読み込みを待ってからウィンドウを開きます。時間がかかりすぎるとブラウザがウィンドウをブロックし、`onNonOAuthError` に `popup_failed_to_open` が渡ります。

アクセストークンの有効期間は 1 時間ほどです。`login({ prompt: '' })` で、許可を求め直さずに新しいものを取得できます。複数の Google アカウントを使う訪問者には、毎回アカウントの選択が出ます。`login({ prompt: '', login_hint: email })` のようにメールアドレスを渡すと省けます。

訪問者は、スコープを個別に拒否できます。`hasGrantedAllScopesGoogle(response, scope, …)` は、指定したスコープがすべて許可されたかを返します。`hasGrantedAnyScopeGoogle` は、1 つでも許可されたかを返します。`response` には、`onSuccess` が受け取った値を渡します。

ブラウザから届いたアクセストークンで、訪問者をログインさせないでください。どのサイト向けのトークンかが分からないため、[別のサイトが、その訪問者のトークンを送ってくるおそれがあります](https://www.rfc-editor.org/rfc/rfc6749#section-10.16)。ログインには `GoogleLogin` か、サーバーがコードと引き換えに受け取る ID トークンを使ってください。

#### サーバーからのアクセス

`flow: 'auth-code'` を指定すると、`onSuccess` はトークンの代わりに `code` を受け取ります。[ログイン](#google-ログイン)の例のようなフォームで、サーバーに送ってください。サーバーは、クライアントシークレットを使って `code` をトークンに交換します。シークレットは、ブラウザに渡してはいけません。

```js
// src/routes/calendar/+page.server.js
import { fail } from '@sveltejs/kit';
import { OAuth2Client } from 'google-auth-library';
import { GOOGLE_CLIENT_SECRET } from '$env/static/private';

const google = new OAuth2Client({
  clientId: 'XYZ.apps.googleusercontent.com',
  clientSecret: GOOGLE_CLIENT_SECRET,
  // コードをウィンドウで受け取るので、アドレスではなくこの値にする
  redirectUri: 'postmessage'
});

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const answer = await google.getToken(String(data.get('code'))).catch(() => undefined);
    if (!answer) return fail(400, { google: false });
    // `answer.tokens` の `access_token`、`refresh_token`、`id_token` は、サーバーだけで扱う
  }
};
```

`refresh_token` があれば、訪問者がいないときもアクセスできます。`id_token` は、`GoogleLogin` の `credential` と同じ種類のトークンです。

`ux_mode: 'redirect'` を指定すると、ウィンドウの代わりに Google のページへ移ります。訪問者は `code` と `state` の付いたアドレスで、サーバーの `redirect_uri` に戻ります。`onSuccess` は呼ばれません。このアドレスをクライアント ID の「承認済みのリダイレクト URI」に追加し、サーバーでは `postmessage` の代わりに指定してください。

`state` にはランダムな値を入れ、サーバー側の Cookie にも保存します。Cookie には `HttpOnly`、`Secure`、`SameSite=Lax` を付けてください。SvelteKit では既定で付きますが、開発中は `Secure` だけ付きません。名前を `__Host-` で始めると、ほかのサブドメインからは設定できなくなります。この名前には HTTPS と `path: '/'` が必要なので、開発中は別の名前にしてください。訪問者が戻ってきたら Cookie を削除し、片方でも値がないときと、両方の値が違うときは、拒否してください。確かめないと、別のサイトが自分のアカウントを訪問者のアカウントにつなげてしまうおそれがあります。

#### オプション

オプションが変化する場合は、オプションを返す関数を渡してください。変化は `login` にも反映されます。応答は、押した時点のハンドラーに届きます。

| オプション                | 型                          | 説明                                                                                                                                                                                                                                                                                           |
| ------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `flow`                    | `'implicit' \| 'auth-code'` | `implicit` はブラウザにアクセストークンを、`auth-code` はサーバー用のコードを渡します。既定値は `implicit`。                                                                                                                                                                                   |
| `scope`                   | `string`                    | `openid profile email` に加える[スコープ](https://developers.google.com/identity/protocols/oauth2/scopes?hl=ja)。空白で区切ります。                                                                                                                                                            |
| `overrideScope`           | `boolean`                   | `scope` に書いたものだけを求めます。                                                                                                                                                                                                                                                           |
| `onSuccess`               | `(response) => void`        | [`access_token`、`expires_in`、`scope`](https://developers.google.com/identity/oauth2/web/reference/js-reference?hl=ja#TokenResponse) を受け取ります。`auth-code` では [`code` と `scope`](https://developers.google.com/identity/oauth2/web/reference/js-reference?hl=ja#CodeResponse) です。 |
| `onError`                 | `({ error }) => void`       | Google が `access_denied` などのエラーを返したときに呼ばれます。                                                                                                                                                                                                                               |
| `onNonOAuthError`         | `({ type }) => void`        | 応答がなかったときに呼ばれます。`type` は、ウィンドウが閉じられたら `popup_closed`（訪問者が拒否した場合もあります）、ブラウザがブロックしたら `popup_failed_to_open` です。スクリプトを読み込めなかったときなどは `unknown` になります。                                                      |
| `login_hint`              | `string`                    | 訪問者のメールアドレス。アカウントの選択を省けます。                                                                                                                                                                                                                                           |
| `hd`                      | `string`                    | Google Workspace のドメイン。                                                                                                                                                                                                                                                                  |
| `state`                   | `string`                    | 応答にそのまま返る文字列。                                                                                                                                                                                                                                                                     |
| `include_granted_scopes`  | `boolean`                   | `false` にすると、以前に許可されたスコープを含めません。                                                                                                                                                                                                                                       |
| `prompt`                  | `string`                    | `implicit` 専用。`''`、`'none'`、`'consent'`、`'select_account'` のいずれか。既定値は `'select_account'`。                                                                                                                                                                                     |
| `select_account`          | `boolean`                   | `auth-code` 専用。訪問者がアカウントを選べるようにします。                                                                                                                                                                                                                                     |
| `ux_mode`、`redirect_uri` | `string`                    | `auth-code` 専用。上の説明を見てください。                                                                                                                                                                                                                                                     |

`implicit` では、`login` にオブジェクトを渡すと、その 1 回だけ `scope`、`prompt`、`login_hint`、`state`、`include_granted_scopes` を変えられます。

### `GoogleOAuthProvider`

| Prop                  | 型           | 説明                                                                        |
| --------------------- | ------------ | --------------------------------------------------------------------------- |
| `clientId`            | `string`     | 必須。公開してよいクライアント ID。                                         |
| `locale`              | `string`     | ボタンと One Tap の言語コード。指定しなければ、ブラウザの言語が使われます。 |
| `onScriptLoadSuccess` | `() => void` | スクリプトを読み込んだときに呼ばれます。                                    |
| `onScriptLoadError`   | `() => void` | コンテンツブロッカーなどで、スクリプトを読み込めなかったときに呼ばれます。  |
| `nonce`               | `string`     | script 要素に付ける CSP の nonce。                                          |

`useGoogleOAuth()` は、`clientId`、`locale`、`scriptLoadedSuccessfully` を持つオブジェクトを返します。`scriptLoadedSuccessfully` は変化するので、分割代入はしないでください。

### `@react-oauth/google` からの移行

| React                                                   | Svelte                                                                            |
| ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `import { GoogleLogin } from '@react-oauth/google'`     | `import { GoogleLogin } from 'svelte-third-parties/google-oauth'`                 |
| `useGoogleOneTapLogin({ onSuccess, disabled })`         | `useGoogleOneTapLogin(() => ({ onSuccess, disabled }))`。変化が反映されます       |
| `const { scriptLoadedSuccessfully } = useGoogleOAuth()` | `const google = useGoogleOAuth()` と `google.scriptLoadedSuccessfully`            |
| `containerProps={{ className }}`                        | `containerProps={{ class: '…' }}`                                                 |
| プロバイダーがスクリプトを読み込む                      | ボタン、One Tap、`useGoogleLogin`、`useGoogleOAuth` のいずれかが読み込む          |
| `useGoogleLogin({ scope, onSuccess })`                  | 同じ書き方。`useGoogleLogin(() => ({ scope, onSuccess }))` なら変化が反映されます |

## PayPal

`PayPalOneTimePaymentButton` は、[PayPal](https://developer.paypal.com/) のボタンを表示し、支払いを受け付けます。PayPal は、ボタンが画面に近づいたときに読み込まれます。それまでボタンの場所を空けておくので、ページの表示はずれません。PayPal の SDK はバージョン 6 を使います。ページの中に置く[カードの入力欄](#カードの入力欄)、[ほかの支払い方法](#後払いログイン不要のカード払いなど)、[定期購入](#定期購入)、[アカウントの保存](#カードやアカウントの保存)にも対応しています。`PayPalButtons` については、[バージョン 5](#バージョン-5-の-sdk) をご覧ください。

[PayPal のダッシュボード](https://developer.paypal.com/dashboard/applications/sandbox)でアプリを作ってください。クライアント ID は公開して構いませんが、シークレットはブラウザに渡してはいけません。

```svelte
<script>
  import { PayPalOneTimePaymentButton, PayPalProvider } from 'svelte-third-parties/paypal';

  let message = $state('');

  const send = (method, body) => fetch('/orders', { method, body: JSON.stringify(body) });
</script>

<PayPalProvider clientId="XYZ" environment="sandbox">
  <PayPalOneTimePaymentButton
    createOrder={async () => (await send('POST')).json()}
    onApprove={async ({ orderId }) => {
      const response = await send('PUT', { orderId }).catch(() => undefined);
      if (response?.status === 402) throw new Error('PayPal has declined the payment');
      // 応答がないときも同じ。入金済みかもしれず、もう一度支払うと二重払いになる
      message = response?.status === 200 ? 'ありがとうございました。' : '入金を確認したらお知らせします。';
    }}
    onError={() => (message = '支払いに失敗しました。もう一度お試しください。')}
  />
</PayPalProvider>

<p>{message}</p>
```

注文はサーバーで作り、訪問者が承認したあとに、サーバーで代金を受け取ります。SvelteKit の例です。

```js
// src/routes/orders/+server.js
import { error, json } from '@sveltejs/kit';
import { PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET } from '$env/static/private';

// 本番では https://api-m.paypal.com を使う
const API = 'https://api-m.sandbox.paypal.com';

async function post(path, headers, body) {
  const response = await fetch(API + path, { method: 'POST', headers, body });
  const data = await response.json();
  // 訪問者の銀行が断った場合など。もう一度試せば通ることがある
  if (data.details?.[0].issue === 'INSTRUMENT_DECLINED') error(402, 'The payment was declined');
  if (!response.ok) error(502, 'PayPal has refused the request');
  return data;
}

async function paypal(path, body) {
  const login = { Authorization: `Basic ${btoa(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`)}` };
  const { access_token } = await post(
    '/v1/oauth2/token',
    login,
    new URLSearchParams({ grant_type: 'client_credentials' })
  );
  const headers = { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' };
  return post(path, headers, body && JSON.stringify(body));
}

// ブラウザから届く値は訪問者が変えられるので、金額はサーバーで決める
export async function POST() {
  const order = await paypal('/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [{ amount: { currency_code: 'USD', value: '10.00' } }]
  });
  // 何の注文か、誰の注文かを、注文 ID と一緒にデータベースなどへ記録しておく
  return json({ orderId: order.id });
}

// 訪問者が承認した注文の代金を受け取る
export async function PUT({ request }) {
  const { orderId } = await request.json();
  if (!/^\w+$/.test(orderId)) error(400);
  const order = await paypal(`/v2/checkout/orders/${orderId}/capture`);
  const { status } = order.purchase_units[0].payments.captures[0];
  if (status === 'DECLINED' || status === 'FAILED') error(402, 'The payment was declined');
  if (status !== 'COMPLETED') return new Response(null, { status: 202 });
  // ここで入金が済んでいる。注文の記録を調べて、注文した人に商品を渡す
  return new Response();
}
```

`onApprove` はブラウザで呼ばれるので、支払いの証明にはなりません。商品は、サーバーで代金を受け取ってから渡してください。受け取りの状態が `PENDING` のときは、あとから入金されることがあります。応答が途中で失われたときは、すでに入金されているかもしれません。どちらの場合も、訪問者にもう一度支払うよう求めないでください。結果は [webhook](https://developer.paypal.com/api/rest/webhooks/) で分かります。

`environment="sandbox"` はテスト用です。[PayPal が用意するテスト用アカウント](https://developer.paypal.com/tools/sandbox/accounts/)で支払いを試せます。本番の支払いと、米国以外向けのテストには、PayPal のビジネスアカウントが必要です。本番では `production` を指定し、本番用アプリのクライアント ID とシークレットを使い、サーバーの接続先も変えてください。クライアント ID を変えるだけでは、環境は切り替わりません。一方の環境を読み込んだページでは、ページ全体を読み込み直すまで、もう一方を使えません。`clientId="test"` を指定すると、アカウントがなくてもボタンを表示して PayPal を開けます。支払いはできません。カードの入力欄と `useEligibleMethods` には、自分のクライアント ID が必要です。

ボタンの大きさは、幅 225 ピクセル、高さ 45 ピクセルです。`:global(paypal-button) { width: 100%; }` のように、ボタンに届く CSS で変えられます。

PayPal はウィンドウで開きます。`Cross-Origin-Opener-Policy` が `same-origin` だと、ウィンドウとの連絡が切れます。`same-origin-allow-popups` を使ってください。

### `PayPalOneTimePaymentButton`

支払いには、ボタンを押した時点の props が使われます。PayPal が開いている間に props が変わっても、その支払いには影響しません。ボタンがページから消えると、PayPal も閉じます。

| Prop                      | 型                           | 説明                                                                                                                                                                               |
| ------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createOrder`             | `() => Promise<{ orderId }>` | 押されたときに注文を作ります。                                                                                                                                                     |
| `orderId`                 | `string`                     | すでにある注文を使う場合に、`createOrder` の代わりに指定します。                                                                                                                   |
| `onApprove`               | `(data) => Promise<void>`    | 必須。訪問者が支払いを承認したときに、`orderId` と `payerId` を受け取ります。PayPal は Promise の完了を待ち、失敗したら `onError` を呼びます。                                     |
| `onCancel`                | `(data) => void`             | 訪問者が PayPal を閉じたときに呼ばれます。注文がまだなければ、`orderId` はありません。                                                                                             |
| `onError`                 | `(error) => void`            | 支払いに失敗したときに呼ばれます。`createOrder` の失敗も届きます。指定しなければ、エラーはコンソールに出ます。                                                                     |
| `onComplete`              | `(data) => void`             | 最後に呼ばれます。`paymentSessionState` は `approved`、`canceled`、`error` のいずれかです。                                                                                        |
| `onShippingAddressChange` | `(data) => Promise<void>`    | 訪問者が PayPal で住所を変えたときに呼ばれます。サーバーで注文を更新してください。`data.errors` のどれかを throw すると、その住所を断れます。                                      |
| `onShippingOptionsChange` | `(data) => Promise<void>`    | 配送方法が変わったときに、同じように呼ばれます。                                                                                                                                   |
| `presentationMode`        | `string`                     | 既定の `auto` はウィンドウを開き、ブラウザにブロックされたらページの上に重ねて表示します。ほかに `popup`、`modal`、`redirect`、`payment-handler`、`direct-app-switch` があります。 |
| `fullPageOverlay`         | `{ enabled: boolean }`       | ウィンドウが開いている間、PayPal がページを覆うかどうか。                                                                                                                          |
| `type`                    | `string`                     | ボタンの文言。既定の `pay` のほか、`checkout`、`buynow`、`donate`、`subscribe` があります。                                                                                        |
| `disabled`                | `boolean`                    | ボタンを無効にします。                                                                                                                                                             |
| `commit`                  | `boolean`                    | PayPal での承認で支払いが確定するか、あなたのページで手続きが続くかを、訪問者に示します。                                                                                          |
| `savePayment`             | `boolean`                    | 注文で求めている場合に、次回のために支払い方法を保存します。                                                                                                                       |
| `testBuyerCountry`        | `string`                     | テストで使う訪問者の国。`sandbox` 専用です。                                                                                                                                       |

`presentationMode="redirect"` では、訪問者はいったんページを離れ、注文に指定した `return_url` か `cancel_url` に戻ります。どちらのページにも、同じボタンを置いてください。戻ったときに、そこで `onApprove` か `onCancel` が呼ばれます。PayPal はアドレスに `token` と `PayerID` を加えるので、`onApprove` で別のページに移ってください。そのままだと、訪問者がページを読み込み直したときに、もう一度呼ばれます。

### 自分で用意した PayPal のボタン

`usePayPalOneTimePaymentSession` は、`type` と `disabled` を除く同じオプションを受け取ります。プロバイダーの内側のコンポーネントで使います。

```svelte
<script>
  import { usePayPalOneTimePaymentSession } from 'svelte-third-parties/paypal';

  let { orderId, onApprove } = $props();

  const session = usePayPalOneTimePaymentSession(() => ({ orderId, onApprove }));
</script>

<button onclick={session.handleClick} disabled={session.isPending || session.error !== null}>PayPal で支払う</button>
```

オプションが変化する場合は、オプションを返す関数を渡してください。`handleClick` は、クリックの処理の中で直接呼びます。そうしないと、ブラウザがウィンドウをブロックします。時間のかかる処理は `createOrder` に書いてください。`handleCancel()` は PayPal を閉じて `onCancel` を呼び、`handleDestroy()` は何も呼ばずに閉じます。`isPending` と `error` は変化するので、分割代入はしないでください。

`presentationMode: 'redirect'` と `autoRedirect: { enabled: false }` を指定すると、`handleClick` は `redirectURL` を返します。ページは移動しません。

### カードの入力欄

訪問者は、あなたのページの中でカードの情報を入力します。PayPal のアカウントは要りません。それぞれの欄は PayPal の `<iframe>` なので、カードの情報があなたのコードに渡ることはありません。[37 か国](https://developer.paypal.com/expanded/eligibility)で使え、日本も含まれます。PayPal のアカウントで、カード払いが許可されている必要があります。PayPal は、欄が画面に近づいたときに読み込まれます。同じプロバイダーでボタンも使う場合は、`components` に `paypal-payments` も加えてください。

```svelte
<script>
  import {
    PayPalCardCvvField,
    PayPalCardExpiryField,
    PayPalCardFieldsProvider,
    PayPalCardNumberField,
    PayPalProvider
  } from 'svelte-third-parties/paypal';
  import Pay from './Pay.svelte';
</script>

<PayPalProvider clientId="XYZ" environment="sandbox" components={['card-fields']}>
  <PayPalCardFieldsProvider>
    <PayPalCardNumberField placeholder="カード番号" />
    <PayPalCardExpiryField placeholder="月/年" />
    <PayPalCardCvvField placeholder="CVV" />
    <Pay />
  </PayPalCardFieldsProvider>
</PayPalProvider>
```

```svelte
<!-- Pay.svelte -->
<script>
  import { usePayPalCardFields, usePayPalCardFieldsOneTimePaymentSession } from 'svelte-third-parties/paypal';

  const card = usePayPalCardFields();
  const { submit } = usePayPalCardFieldsOneTimePaymentSession();

  let message = $state('');
  let paying = $state(false);

  const send = (method, body) => fetch('/orders', { method, body: JSON.stringify(body) });

  async function createOrder() {
    const response = await send('POST');
    return (await response.json()).orderId;
  }

  function retry(reason) {
    message = reason;
    paying = false;
  }

  async function pay() {
    paying = true;
    const result = await submit(createOrder());
    if (result?.state === 'canceled') return retry('');
    if (result?.state !== 'succeeded') return retry('支払いに失敗しました。カードの情報をご確認ください。');
    const response = await send('PUT', { orderId: result.data.orderId }).catch(() => undefined);
    if (response?.status === 402) return retry('カードが承認されませんでした。');
    // 応答がないときも、ボタンは押せないままにする。入金済みかもしれず、もう一度支払うと二重になる
    message = response?.status === 200 ? 'ありがとうございました。' : '入金を確認できしだい、お知らせします。';
  }
</script>

<button onclick={pay} disabled={paying || card.error !== null}>支払う</button>
<p>{message}</p>
```

サーバーは最初の例と同じです。ボタンと同じく、支払いの証明になるのは、サーバーでの代金の受け取りです。

`submit` には、注文の ID かその Promise を渡します。オプションとして `billingAddress` と `name` も渡せます。`submit` は reject されません。PayPal から応答があれば、それを返します。応答の `state` は `succeeded`、`failed` のほか、銀行の本人確認を訪問者が閉じたときの `canceled` です。欄が空のときなど、応答がなければ `undefined` を返し、理由はセッションの `error` に入ります。支払い中にもう一度呼んでも、二重には送られず、同じ応答が返ります。支払い中に欄がページから消えると、`error` で終わります。カードの情報は PayPal に届いているかもしれないので、支払いが済んでいるかをサーバーで調べてください。

3D セキュアを使うには、[注文](https://developer.paypal.com/expanded/3d-secure)の `payment_source.card.attributes.verification.method` に `SCA_WHEN_REQUIRED` か `SCA_ALWAYS` を指定します。PayPal は、銀行の本人確認をページの上に表示します。`data.liabilityShift` で、[不正利用の責任を銀行が負うか](https://developer.paypal.com/platforms/checkout/advanced/customize/3d-secure/response-parameters)が分かります。ブラウザから届く値は訪問者が変えられるので、代金を受け取るかどうかはサーバーで判断してください。

`PayPalCardNumberField` は必須です。`PayPalCardExpiryField`、`PayPalCardCvvField`、`PayPalCardNameField` は、`{#if}` などで出し入れできます。どの欄も、次の props を受け取ります。

| Prop                                                      | 型       | 説明                                                                                                                                |
| --------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `placeholder`、`label`                                    | `string` | 欄の中の文言。20 文字までです。                                                                                                     |
| `ariaLabel`、`ariaDescription`、`ariaInvalidErrorMessage` | `string` | スクリーンリーダー向けの文言。こちらも 20 文字までです。                                                                            |
| `style`                                                   | `object` | 欄の中のスタイル。ページの CSS は届かないので、`{ input: { fontSize: '1rem' }, '.invalid': { color: 'red' } }` のように指定します。 |
| `containerClassName`、`containerStyles`                   | `string` | 欄を囲む要素のクラスと CSS。欄は、この要素と同じ大きさになります。高さは、指定しなければ 3rem です。                                |

最初の 3 行の値を変えると、すべての欄が作り直され、入力した内容は消えます。支払い中に変えた場合は、支払いが終わってから作り直されます。

`PayPalCardFieldsProvider` には、`{ value: '10.00', currencyCode: 'USD' }` のような `amount` と、2 つのブランドを持つカードでブランドを選べるようにする `isCobrandedEligible` を渡せます。`change`、`focus`、`blur`、`empty`、`notempty`、`validitychange`、`cardtypechange` と、Enter キーで呼ばれる `inputsubmit` には、関数を渡します。関数は `{ data, sender }` を受け取ります。番号が正しく入力されたかは `data.number.isValid`、カードの種類の候補は `data.cards` で分かります。

欄を表示できないときや、PayPal が `amount` を受け付けないときは、`usePayPalCardFields()` の `error` に理由が入ります。`usePayPalCardFieldsSavePaymentSession()` は、支払いをせずに[カードを保存](#カードやアカウントの保存)します。

### 訪問者が使える支払い方法

`useEligibleMethods` は、使える支払い方法を PayPal に問い合わせます。プロバイダーの内側のコンポーネントで使います。

```svelte
<!-- Methods.svelte -->
<script>
  import { useEligibleMethods } from 'svelte-third-parties/paypal';

  const eligible = useEligibleMethods({ payload: { currencyCode: 'USD' } });
</script>

{#if eligible.eligiblePaymentMethods?.isEligible('advanced_cards')}
  <p>カードで支払えます。</p>
{/if}
```

`payload` には `currencyCode`、`amount`、`paymentFlow` を指定できます。支払い方法の名前は、`paypal`、`venmo`、`paylater`、`credit`、ログインせずに使うカード用ボタンの `card`、カードの入力欄の `advanced_cards` などです。PayPal は、`components` に書いた機能についてだけ答えます。返り値は、`eligiblePaymentMethods`、`isLoading`、`error` を持つオブジェクトです。`eligiblePaymentMethods` は、応答が届くまで `null` です。値は変化するので、分割代入はしないでください。オプションが変化する場合は、オプションを返す関数を渡します。同じ内容の問い合わせは、コンポーネントがいくつあっても 1 回で済みます。

サーバーで `/v2/payments/find-eligible-methods` に問い合わせ済みなら、その応答をプロバイダーの `eligibleMethodsResponse` に渡してください。`payload` のない `useEligibleMethods` は、それを使い、問い合わせをしません。

カードの入力欄とこの問い合わせに必要な許可を、PayPal は 1 つのページで最初の `clientId` にだけ出します。別の `clientId` に変えると、ページ全体を読み込み直すまで、どちらも `error` になります。ボタンはそのまま使えます。

### 後払い、ログイン不要のカード払いなど

次のボタンも、`PayPalProvider` の内側で使います。表に書いた違いのほかは、`PayPalOneTimePaymentButton` と同じ props を受け取ります。プロバイダーの `components` に、必要な機能を書いてください。

| ボタン                                                                               | `components` に書く機能 | 用途                                                                                                                |
| ------------------------------------------------------------------------------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `PayLaterOneTimePaymentButton`                                                       | `paypal-payments`       | 後払いと分割払い。`type` はありません。                                                                             |
| `PayPalCreditOneTimePaymentButton`                                                   | `paypal-payments`       | PayPal Credit。`type` はありません。                                                                                |
| `PayPalGuestPaymentButton`                                                           | `paypal-guest-payments` | PayPal のアカウントが要らないカード払い。入力欄はボタンの下に開きます。`type` と `presentationMode` はありません。  |
| `VenmoOneTimePaymentButton`                                                          | `venmo-payments`        | 米国の訪問者向けの Venmo。配送先に関する関数はなく、`presentationMode` は `auto`、`popup`、`modal` のいずれかです。 |
| `PayPalSubscriptionButton`                                                           | `paypal-subscriptions`  | [定期購入](#定期購入)。`createSubscription` を渡します。`redirect` と `direct-app-switch` は使えません。            |
| `PayPalSavePaymentButton`、`PayPalCreditSavePaymentButton`、`VenmoSavePaymentButton` | 支払い用のボタンと同じ  | 次回以降のための[アカウントの保存](#カードやアカウントの保存)。`createVaultToken` を渡します。                      |

```svelte
<!-- Buttons.svelte -->
<script>
  import {
    PayLaterOneTimePaymentButton,
    PayPalGuestPaymentButton,
    PayPalOneTimePaymentButton,
    useEligibleMethods
  } from 'svelte-third-parties/paypal';

  // 最初の例の `createOrder`、`onApprove`、`onError`
  const payment = $props();

  useEligibleMethods({ payload: { currencyCode: 'USD', paymentFlow: 'ONE_TIME_PAYMENT' } });
</script>

<PayPalOneTimePaymentButton {...payment} />
<PayLaterOneTimePaymentButton {...payment} />
<PayPalGuestPaymentButton {...payment} />
```

```svelte
<PayPalProvider clientId="XYZ" environment="sandbox" components={['paypal-payments', 'paypal-guest-payments']}>
  <Buttons {createOrder} {onApprove} {onError} />
</PayPalProvider>
```

後払いと PayPal Credit のボタンは、訪問者が使えると PayPal が答えた場合だけ表示されます。同じプロバイダーの内側で `useEligibleMethods` を呼ぶか、プロバイダーに `eligibleMethodsResponse` を渡してください。表示されない間は場所を取らないので、`{#if}` で囲む必要はありません。ほかのボタンを出すかどうかは、`isEligible` で決められます。使われるのは最後に届いた応答です。`paymentFlow` には、ボタンの用途に合わせて `ONE_TIME_PAYMENT`、`RECURRING_PAYMENT`、`VAULT_WITHOUT_PAYMENT` のいずれかを指定してください。テスト環境で試したところ、PayPal Credit を使えるという応答は、後ろの 2 つでだけ返りました。

どの支払い方法を受け付けられるかは、[お店のアカウントの国](https://developer.paypal.com/expanded/eligibility)によって変わります。後払いは米国、英国、ドイツ、フランス、イタリア、スペイン、オーストラリア、PayPal Credit は米国と英国、Venmo は米国が対象です。日本は、どれにも含まれていません。テスト環境では、`testBuyerCountry="US"` を指定すると、米国の訪問者向けの表示を試せます。

自分で用意したボタンには、`usePayLaterOneTimePaymentSession`、`usePayPalCreditOneTimePaymentSession`、`usePayPalGuestPaymentSession`、`useVenmoOneTimePaymentSession`、`usePayPalSubscriptionPaymentSession`、`usePayPalSavePaymentSession`、`usePayPalCreditSavePaymentSession`、`useVenmoSavePaymentSession` を使います。アカウントが要らないカード払いだけは、PayPal のボタンが必要です。入力欄は、その下に開きます。このボタンは、入力欄が開いている間は PayPal が無効にし、閉じると有効に戻します。支払いを始めさせたくないときは、`handleClick` を呼ばないでください。

```svelte
<script>
  import { usePayPalGuestPaymentSession } from 'svelte-third-parties/paypal';

  let { createOrder, onApprove } = $props();

  const session = usePayPalGuestPaymentSession(() => ({ createOrder, onApprove }));
</script>

<paypal-basic-card-container>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <paypal-basic-card-button bind:this={session.buttonRef.current} onclick={session.handleClick}
  ></paypal-basic-card-button>
</paypal-basic-card-container>
```

`presentationMode="redirect"` で支払いから戻ったときは、訪問者がどのボタンを使ったかにかかわらず、支払い用の最初のボタンが結果を受け取ります。`onApprove` には、どのボタンにも同じ関数を渡してください。アカウントの保存から戻ったときは、保存用の最初のボタンが受け取ります。

### 定期購入

PayPal で[プラン](https://developer.paypal.com/docs/subscriptions/)を作ってください。サーバーでは、そのプランで定期購入を作ります。最初の例の `API`、`post`、`paypal` を、必要な import と一緒に `src/lib/server/paypal.js` に移し、`paypal` を export して使ってください。

```js
// src/routes/subscriptions/+server.js
import { json } from '@sveltejs/kit';
import { paypal } from '$lib/server/paypal';

export async function POST() {
  const { id } = await paypal('/v1/billing/subscriptions', { plan_id: 'P-XYZ' });
  // 誰の申し込みかを、この ID と一緒に記録しておく
  return json({ subscriptionId: id });
}
```

```svelte
<PayPalProvider clientId="XYZ" environment="sandbox" components={['paypal-subscriptions']}>
  <PayPalSubscriptionButton
    createSubscription={async () => (await fetch('/subscriptions', { method: 'POST' })).json()}
    onApprove={async () => {
      message = 'ありがとうございます。定期購入が始まったらお知らせします。';
    }}
  />
</PayPalProvider>
```

ここでも、`onApprove` は申し込みの証明にはなりません。商品やサービスを提供する前に、記録しておいた ID を使って、サーバーから PayPal の `/v1/billing/subscriptions/ID` に GET で問い合わせてください。`status` が `ACTIVE` なら有効です。上の `paypal` 関数で送れるのは POST だけです。解約などの変化は [webhook](https://developer.paypal.com/api/rest/webhooks/) で分かります。

### カードやアカウントの保存

訪問者がその場にいなくても次回以降の代金を受け取れるように、支払い方法を保存できます。サーバーでは 2 つの処理が必要です。訪問者の承認の前にセットアップトークンを作り、承認のあとで支払い用トークンに交換します。交換しなければ、何も保存されません。同じ `paypal` 関数を使うと、次のように書けます。

```js
// src/routes/payment-methods/+server.js
import { json } from '@sveltejs/kit';
import { paypal } from '$lib/server/paypal';

export async function POST() {
  const { id } = await paypal('/v3/vault/setup-tokens', {
    payment_source: {
      paypal: {
        usage_type: 'MERCHANT',
        experience_context: { return_url: 'https://example.com/account', cancel_url: 'https://example.com/account' }
      }
    }
  });
  return json({ vaultSetupToken: id });
}

// 訪問者が承認したあとに呼ばれる
export async function PUT({ request }) {
  const { vaultSetupToken } = await request.json();
  const { id } = await paypal('/v3/vault/payment-tokens', {
    payment_source: { token: { id: vaultSetupToken, type: 'SETUP_TOKEN' } }
  });
  // この ID を訪問者のアカウントに記録する。支払いに使えるので、ブラウザには渡さない
  return new Response();
}
```

```svelte
<PayPalSavePaymentButton
  createVaultToken={async () => (await fetch('/payment-methods', { method: 'POST' })).json()}
  onApprove={async ({ vaultSetupToken }) => {
    const response = await fetch('/payment-methods', { method: 'PUT', body: JSON.stringify({ vaultSetupToken }) });
    if (!response.ok) throw new Error('アカウントを保存できませんでした');
  }}
/>
```

カードを保存する場合は、セットアップトークンを `payment_source: { card: {} }` で作り、ボタンの代わりに[カードの入力欄](#カードの入力欄)を使います。`usePayPalCardFieldsSavePaymentSession()` の `submit` にセットアップトークンを渡し、`state` が `succeeded` なら、`data.vaultSetupToken` をサーバーに送って交換してください。カードの保存には、`clientId` の代わりに `clientToken` が必要です。1 つの `PayPalCardFieldsProvider` でできるのは、支払いか保存のどちらかです。

交換するのは、同じ訪問者のためにサーバーで作ったセットアップトークンだけにしてください。どちらの処理も、ログインした訪問者だけが使えるようにします。代金を受け取るときは、支払い用トークンを `vault_id` に指定して注文を作ります。`payment_source: { paypal: { vault_id: '…' } }` のように書き、カードの場合は `paypal` を `card` に変えます。

### `PayPalProvider`

| Prop                                                                                             | 型                          | 説明                                                                                                   |
| ------------------------------------------------------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------ |
| `clientId`                                                                                       | `string \| Promise<string>` | クライアント ID。PayPal は値が届いてから始まるので、最初は `undefined` でも構いません。                |
| `clientToken`                                                                                    | `string \| Promise<string>` | サーバーで発行したクライアントトークン。`clientId` の代わりに指定します。                              |
| `environment`                                                                                    | `'sandbox' \| 'production'` | 必須。                                                                                                 |
| `components`                                                                                     | `string[]`                  | 読み込む [PayPal の機能](https://developer.paypal.com/sdk/js/set-up)。既定値は `['paypal-payments']`。 |
| `locale`                                                                                         | `string`                    | `ja-JP` などの言語。指定しなければ、ブラウザの言語が使われます。                                       |
| `pageType`                                                                                       | `string`                    | `checkout` や `product-details` など、PayPal の統計に使われるページの種類。                            |
| `merchantId`、`partnerAttributionId`、`clientMetadataId`、`shopperSessionId`、`testBuyerCountry` | `string`                    | そのまま PayPal に渡されます。                                                                         |
| `eligibleMethodsResponse`                                                                        | `object`                    | サーバーで受け取った、`useEligibleMethods` 用の応答。                                                  |
| `debug`                                                                                          | `boolean`                   | PayPal がコンソールに出す情報を増やします。                                                            |
| `dataNamespace`                                                                                  | `string`                    | `window` に置く SDK の名前。                                                                           |
| `nonce`                                                                                          | `string`                    | スクリプトに付ける CSP の nonce。                                                                      |

`usePayPal()` は、ページの読み込みが終わってから PayPal を読み込み、`sdkInstance`、`loadingStatus`、`error`、`isHydrated`、`eligiblePaymentMethods` を持つオブジェクトを返します。`eligiblePaymentMethods` は、`useEligibleMethods` に最後に届いた応答です。`loadingStatus` は `pending`、`resolved`、`rejected` のいずれかです。値は変化するので、分割代入はしないでください。このパッケージにコンポーネントがない機能も、`sdkInstance` から使えます。その場合は、`paypal-messages` などの機能名を `components` に加えてください。

### バージョン 5 の SDK

`svelte-third-parties/paypal/sdk-v5` は、バージョン 5 の SDK 用です。`PayPalButtons` は、PayPal、カード、後払いなど、訪問者の国で使える支払い方法のボタンをまとめて表示します。同じ名前を使っているコードを移すときに使ってください。それ以外では、PayPal は[バージョン 6 を勧めています](https://developer.paypal.com/pay-later/upgrade)。バージョン 5 に届くのはセキュリティの修正だけで、新機能は増えません。

```svelte
<script>
  import { PayPalButtons, PayPalScriptProvider } from 'svelte-third-parties/paypal/sdk-v5';

  let message = $state('');

  const send = (method, body) => fetch('/orders', { method, body: JSON.stringify(body) });
</script>

<PayPalScriptProvider options={{ clientId: 'XYZ', currency: 'USD' }}>
  <PayPalButtons
    createOrder={async () => (await (await send('POST')).json()).orderId}
    onApprove={async ({ orderID }) => {
      const response = await send('PUT', { orderId: orderID }).catch(() => undefined);
      if (response?.status === 402) message = '支払いが承認されませんでした。もう一度お試しください。';
      else message = response?.status === 200 ? 'ありがとうございました。' : '入金を確認できしだい、お知らせします。';
    }}
    onError={() => (message = '支払いに失敗しました。もう一度お試しください。')}
  />
</PayPalScriptProvider>

<p>{message}</p>
```

サーバーは最初の例と同じです。テストかどうかは PayPal がクライアント ID から判断するので、`environment` は不要です。`currency` は注文の通貨に合わせてください。

ボタンは、表示領域に近づいたときに PayPal を読み込みます。ボタンの高さは訪問者によって変わるため、表示されると下の内容が動きます。`min-height` を指定した `class` を付けると、場所を空けておけます。`Cross-Origin-Opener-Policy` が `same-origin` だと、このバージョンも正しく動きません。

通貨などの `options` や、`style` などの prop を変えると、PayPal はボタンを描き直し、進行中の支払いを閉じます。変更前の設定で支払われることはありません。ほかの `PayPalScriptProvider` のボタンはそのままです。進行中の支払いでは、クリックした時点の関数が最後まで使われます。

`PayPalButtons` には、[`paypal.Buttons` のオプション](https://developer.paypal.com/sdk/js/reference/#buttons)と次の prop を渡せます。

| Prop            | 型                                   | 説明                                                                                                                      |
| --------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| `createOrder`   | `(data, actions) => Promise<string>` | サーバーで注文を作り、その ID を返します。                                                                                |
| `onApprove`     | `(data, actions) => Promise<void>`   | 訪問者が支払いを承認すると、`orderID` と `payerID` を付けて呼ばれます。                                                   |
| `onCancel`      | `(data, actions) => void`            | 訪問者が PayPal を閉じると呼ばれます。                                                                                    |
| `onError`       | `(error) => void`                    | 支払いの失敗、`createOrder` の失敗、PayPal の読み込みや表示の失敗で呼ばれます。指定しないと、エラーはコンソールに出ます。 |
| `onClick`       | `(data, actions) => void`            | 支払いの前に呼ばれます。フォームに不備があるときなどは、`actions.reject()` を返すと止められます。                         |
| `onInit`        | `(data, actions) => void`            | ボタンが表示されると呼ばれます。`actions` には `disable` と `enable` があります。                                         |
| `fundingSource` | `string`                             | `FUNDING.CARD` のように、1 つの支払い方法のボタンだけを表示します。`FUNDING` はこのパッケージにあります。                 |
| `children`      | `Snippet`                            | 訪問者がそのボタンを使えないときに表示します。                                                                            |
| `style`         | `object`                             | ボタンの[色、形、文言、並べ方、高さ](https://developer.paypal.com/sdk/js/reference/#style)。                              |
| `message`       | `object`                             | `{ amount: 100 }` のように渡すと、分割払いの案内を表示します。`components` に `messages` が必要です。                     |
| `disabled`      | `boolean`                            | 支払いを始められないようにし、ボタンを薄く表示します。                                                                    |
| `forceReRender` | `unknown[]`                          | 配列の中の値が変わると、ボタンを描き直します。                                                                            |
| `class`         | `string`                             | ボタンを囲む要素のクラス。                                                                                                |

`PayPalScriptProvider` の `options` には、[スクリプトのオプション](https://developer.paypal.com/sdk/js/configuration/)を `disableFunding` や `dataCspNonce` のような書き方で渡します。`deferLoading` を付けると、`dispatch` を呼ぶまで読み込みません。

```svelte
<script>
  import { usePayPalScriptReducer } from 'svelte-third-parties/paypal/sdk-v5';

  const [paypal, dispatch] = usePayPalScriptReducer();
</script>

{#if paypal.isPending}<p>読み込み中</p>{/if}
<button onclick={() => dispatch({ type: 'setLoadingStatus', value: 'pending' })}>支払う</button>
```

`usePayPalScriptReducer` は、プロバイダーの中のコンポーネントで呼んでください。`deferLoading` がなければ、ページの読み込みが終わってから PayPal を読み込みます。`paypal` には `isInitial`、`isPending`、`isResolved`、`isRejected`、`loadingStatusErrorMessage`、`options` があります。値は変化するので、分割代入はしないでください。このパッケージにコンポーネントがない機能は、SDK そのものである `paypal.sdk` から使えます。たとえば `components` に `marks` を加えると、`paypal.sdk.Marks().render('#marks')` が動きます。

どちらのバージョンも `window.paypal` を変更しないので、クライアント側で画面を移っても互いに影響しません。ただし PayPal は、[1 つのページで両方を使わないよう案内しています](https://developer.paypal.com/pay-later/upgrade)。同時には表示しないでください。

### `@paypal/react-paypal-js` からの移行

`PayPalScriptProvider` と `PayPalButtons` は、バージョン 5 の SDK 用の名前です。React 版のバージョン 11 では `@paypal/react-paypal-js/sdk-v5`、それより前ではパスなしの `@paypal/react-paypal-js` にあります。

| React（バージョン 5）                                                            | Svelte                                                                                                         |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `import { PayPalButtons } from '@paypal/react-paypal-js'`                        | `import { PayPalButtons } from 'svelte-third-parties/paypal/sdk-v5'`                                           |
| プロバイダーが PayPal を読み込む                                                 | 画面に近づいたボタンか `usePayPalScriptReducer` が読み込む                                                     |
| `const [{ isPending }, dispatch] = usePayPalScriptReducer()`                     | `const [paypal, dispatch] = usePayPalScriptReducer()` と `paypal.isPending`                                    |
| `dispatch({ type: 'resetOptions', value })`                                      | 同じ書き方。`options` を変えるだけでも反映されます                                                             |
| `forceReRender={[style]}`                                                        | `style` などの prop には不要                                                                                   |
| `className`                                                                      | `class`                                                                                                        |
| `options={{ 'client-id': '…' }}`                                                 | `options={{ clientId: '…' }}`                                                                                  |
| `window.paypal`                                                                  | `paypal.sdk`。`options` に `dataNamespace: 'paypal'` を渡しても使えますが、設定の異なる 2 つでは共有できません |
| `PayPalMarks`、`PayPalMessages`                                                  | `paypal.sdk.Marks(…)`、`paypal.sdk.Messages(…)`                                                                |
| `PayPalCardFieldsProvider`                                                       | バージョン 6 の[カードの入力欄](#カードの入力欄)                                                               |
| `PayPalHostedFieldsProvider`、`BraintreePayPalButtons`、`appSwitchWhenAvailable` | 対応なし                                                                                                       |
| 支払い中も最新の関数が呼ばれる                                                   | クリックした時点の関数が呼ばれる                                                                               |

`PayPalProvider` と `PayPalOneTimePaymentButton` は、バージョン 6 の SDK 用の名前です。React 版では、`@paypal/react-paypal-js` のバージョン 11 か、バージョン 9 と 10 の `@paypal/react-paypal-js/sdk-v6` にあります。ほかのボタンと、それぞれの `use…Session` 関数も、同じ名前です。Apple Pay、Google Pay、後払いの案内の表示、国ごとの支払い方法には対応していません。

| React（バージョン 6）                                                           | Svelte                                                                                                                   |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `import { PayPalProvider } from '@paypal/react-paypal-js'`                      | `import { PayPalProvider } from 'svelte-third-parties/paypal'`                                                           |
| プロバイダーが PayPal を読み込む                                                | 画面に近づいたボタン、`usePayPal`、`usePayPalOneTimePaymentSession` のいずれかが読み込む                                 |
| `const { loadingStatus } = usePayPal()`                                         | `const paypal = usePayPal()` と `paypal.loadingStatus`                                                                   |
| `usePayPalOneTimePaymentSession({ orderId, … })`                                | 同じ書き方。`usePayPalOneTimePaymentSession(() => ({ orderId, … }))` なら変化が反映されます                              |
| `<paypal-button onClick={handleClick}>`                                         | `<paypal-button onclick={session.handleClick}>`                                                                          |
| `createOrder` が失敗すると `handleClick` が reject する                         | `onError` が呼ばれる                                                                                                     |
| `const { submit, submitResponse } = usePayPalCardFieldsOneTimePaymentSession()` | `submit` は同じ書き方で、応答も返します。`submitResponse` は `session.submitResponse` のように、オブジェクトから読みます |
| カードの欄のオプションを変えても反映されない                                    | 欄が作り直される                                                                                                         |
| `containerStyles={{ height: '3rem' }}`                                          | `containerStyles="height: 3rem"`                                                                                         |
| `const { eligiblePaymentMethods } = useEligibleMethods({ payload })`            | `const eligible = useEligibleMethods({ payload })` と `eligible.eligiblePaymentMethods`                                  |
| `@paypal/react-paypal-js/server` の `fetchEligibleMethods`                      | サーバーから `/v2/payments/find-eligible-methods` に問い合わせる                                                         |
| オプションが変わると PayPal が閉じる                                            | 進行中の支払いは、元のオプションのまま続く                                                                               |

## Stripe

`PaymentElement` は、[Stripe の支払いフォーム](https://docs.stripe.com/payments/payment-element)を表示します。カードやウォレットなど、アカウントで有効にした支払い方法が並びます。カードや住所など、[用途ごとの入力欄](#stripe-の入力欄)もあります。

税金や送料を含めた合計を Stripe に計算させたいときは、Checkout Session を使います。[Stripe の支払いページ](#embeddedcheckout)と、[自分のフォーム](#checkoutelementsprovider)のどちらでも表示できます。

スクリプトは、Stripe のパッケージが読み込みます。バージョン 10 の 10.3 以降を使ってください。

```sh
npm install @stripe/stripe-js stripe
```

`stripe` はサーバー用のライブラリです。アカウントには、訪問者に見えて構わない[公開可能キー](https://dashboard.stripe.com/test/apikeys)と、ブラウザに渡してはいけないシークレットキーがあります。`_test_` の付いたキーでは、お金は動きません。

```svelte
<script>
  import { loadStripe } from '@stripe/stripe-js';
  import { Elements, PaymentElement } from 'svelte-third-parties/stripe';

  const loading = loadStripe('pk_test_XYZ');

  let message = $state('');
  let paying = $state(false);

  async function getPayment() {
    const response = await fetch('/payments', { method: 'POST' });
    if (!response.ok) throw new Error('No payment');
    return (await response.json()).clientSecret;
  }

  async function pay(stripe, elements) {
    paying = true;
    message = '';
    try {
      let { error } = await elements.submit();
      if (!error) {
        const clientSecret = await getPayment();
        const confirmParams = { return_url: `${location.origin}/thanks` };
        ({ error } = await stripe.confirmPayment({ elements, clientSecret, confirmParams }));
      }
      message = error?.message ?? '';
    } catch {
      message = '支払いに失敗しました。もう一度お試しください。';
    }
    paying = false;
  }
</script>

<Elements stripe={loading} options={{ mode: 'payment', amount: 1000, currency: 'usd' }}>
  {#snippet children({ stripe, elements })}
    <form
      onsubmit={(event) => {
        event.preventDefault();
        pay(stripe, elements);
      }}
    >
      <PaymentElement />
      <button disabled={!stripe || paying}>10 ドルを支払う</button>
    </form>
  {/snippet}
</Elements>

<p role="status">{message}</p>
```

支払いに成功すると、Stripe が訪問者を `return_url` へ移動させます。そのため `confirmPayment` より後のコードは、失敗したときだけ動きます。支払いはサーバーで作ります。SvelteKit の例です。

```js
// src/routes/payments/+server.js
import { json } from '@sveltejs/kit';
import Stripe from 'stripe';
import { STRIPE_SECRET_KEY } from '$env/static/private';
// 訪問者の注文をデータベースなどから探し、保存する、自分で用意する関数
import { findOrder, saveOrder } from '$lib/server/orders';

const stripe = new Stripe(STRIPE_SECRET_KEY);

export async function POST({ cookies }) {
  const order = await findOrder(cookies);
  let payment = order.paymentId && (await stripe.paymentIntents.retrieve(order.paymentId));

  // やり直すときも、ページを離れて戻ったときも、同じ支払いを使う。2 つ目を作ると、二重払いになるおそれがある。
  // 何度も失敗した支払いは、Stripe が取り消すことがある。取り消された支払いは使えないので、新しく作る
  if (!payment || payment.status === 'canceled') {
    payment = await stripe.paymentIntents.create(
      { amount: order.amount, currency: 'usd', metadata: { order: order.id } },
      { idempotencyKey: `payment-${order.paymentId || order.id}` }
    );
    await saveOrder({ ...order, paymentId: payment.id });
  }
  return json({ clientSecret: payment.client_secret });
}
```

ブラウザから届く値は訪問者が書き換えられるので、金額はサーバーで決めます。`amount` は、通貨の最小単位で指定します。1000 は、ドルなら 10 ドル、円なら 1,000 円です。`options` とサーバーの金額は同じにしてください。割引などで金額が変わるときは、`options` と、サーバーにある支払いの両方を変えます。

支払いを作るときに Stripe がサーバーエラーを返すと、同じ `idempotencyKey` には、少なくとも 1 日は同じエラーが返ります。それでも支払いが作られていることがあるので、新しく作る前に、Stripe にある支払いの `metadata` から注文を探してください。見つかったら、その ID を注文と一緒に保存します。作られたばかりの支払いは検索にすぐには出ないので、見つからないときは、時間をおいてもう一度探します。

ブラウザから届く情報は、支払いの証拠になりません。`return_url` のページが開く前に、訪問者がブラウザを閉じることもあります。商品は、サーバーが [Webhook](https://docs.stripe.com/webhooks) で `payment_intent.succeeded` を受け取ってから渡してください。

Stripe は、サイト全体での動きから不正の兆候を探します。そのため、お店のすべてのページでスクリプトを読み込むことを[勧めています](https://docs.stripe.com/disputes/prevention/advanced-fraud-detection)。その場合は、ルートのレイアウトに `import '@stripe/stripe-js';` を加えます。`loadStripe` を呼んだときにだけ読み込むには、`@stripe/stripe-js/pure` から import してください。

### `Elements`

| Prop       | 型                                | 説明                                                                                                                                                                                      |
| ---------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stripe`   | `Promise<Stripe>`                 | 必須。`loadStripe` の結果。読み込みが済んだ `Stripe` でも、まだ呼んでいないときの `null` でも構いません。`loadStripe` は、マークアップではなくスクリプトの中で呼びます。                  |
| `options`  | `StripeElementsOptions`           | [全体の設定](https://docs.stripe.com/js/elements_object/create)。`mode`、`amount`、`currency` の組か、作成済みの支払いの `clientSecret` を渡します。`appearance` などもここで指定します。 |
| `onError`  | `(error) => void`                 | Stripe を読み込めないときや、Stripe が設定を受け付けないときに実行されます。指定しなければ、エラーはコンソールに出ます。                                                                  |
| `children` | `Snippet<[{ stripe, elements }]>` | [`stripe`](https://docs.stripe.com/js) と [`elements`](https://docs.stripe.com/js/elements_object) のオブジェクトを受け取ります。Stripe を読み込むまでは、どちらも `null` です。          |

設定を変えると、変わった項目だけが Stripe に伝わり、入力済みの内容は残ります。Stripe が受け付けなかった項目は、前の値のままです。項目を省いても前の値が残るので、戻したいときは値を渡してください。

`clientSecret` か `stripe` を別のものにすると、空の入力欄に作り直します。Stripe が新しい設定を受け付けなかったときは、前の内容で支払われないように、正しい設定を渡すまで入力欄を表示しません。

`Elements` の中のコンポーネントからも、2 つのオブジェクトを使えます。

```svelte
<script>
  import { CardElement, useElements, useStripe } from 'svelte-third-parties/stripe';

  const stripe = useStripe();
  const elements = useElements();

  async function save() {
    const card = elements.current.getElement(CardElement);
    const { error, paymentMethod } = await stripe.current.createPaymentMethod({ type: 'card', card });
  }
</script>

<CardElement />
<button disabled={!stripe.current} onclick={save}>カードを保存</button>
```

### Stripe の入力欄

| コンポーネント                                             | 表示するもの                                                                                                    |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `PaymentElement`                                           | すべての支払い方法をまとめたフォーム                                                                            |
| `ExpressCheckoutElement`                                   | Apple Pay、Google Pay、Link、PayPal などのボタン。必須の `onConfirm` の中で、上の例と同じように支払いを進めます |
| `AddressElement`                                           | 住所。`options` の `mode` に、`shipping`（配送先）か `billing`（請求先）を指定します                            |
| `LinkAuthenticationElement`                                | メールアドレスの欄と、Link へのログイン                                                                         |
| `ContactDetailsElement`                                    | メールアドレスの欄。`LinkAuthenticationElement` の代わりに使います                                              |
| `CardElement`                                              | 1 行にまとまったカードの欄                                                                                      |
| `CardNumberElement`、`CardExpiryElement`、`CardCvcElement` | カードの項目ごとに分かれた欄                                                                                    |
| `IbanElement`                                              | ヨーロッパの銀行口座の欄                                                                                        |
| `PaymentMethodMessagingElement`                            | 後払いが使えることの案内                                                                                        |

どれも `id`、`class`、`options` と、`@stripe/react-stripe-js` と同じハンドラーを受け取ります。主なものは次のとおりです。

| Prop          | 説明                                                                                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `options`     | [それぞれの設定](https://docs.stripe.com/js/elements_object/create_payment_element)。変わった項目だけが Stripe に伝わります。                                                                                       |
| `onReady`     | 入力欄が表示されたときに実行されます。`element.focus()` などに使える[要素](https://docs.stripe.com/js/element)を受け取ります。`ExpressCheckoutElement` では、`availablePaymentMethods` の入ったイベントが届きます。 |
| `onChange`    | 訪問者が入力を変えたときに実行されます。`event.complete` で、入力がそろったかが分かります。                                                                                                                         |
| `onLoadError` | 支払いが存在しないなど、Stripe が入力欄を表示できないときに実行されます。                                                                                                                                           |
| `onClick`     | `ExpressCheckoutElement` だけにあります。1 秒以内に `event.resolve` を呼んでください。                                                                                                                              |

同じ `Elements` の中には、それぞれ 1 つしか置けません。`CardElement` と項目ごとに分かれたカードの欄、`ContactDetailsElement` と `LinkAuthenticationElement` も、一緒には置けません。トランジションの途中などでコンポーネントが重なったときは、前のものが消えるのを待ってから表示します。

入力欄は Stripe の iframe なので、ページの CSS は届きません。見た目は、`Elements` の `options` の [`appearance`](https://docs.stripe.com/elements/appearance-api) で変えます。カードと銀行口座の欄では、それぞれの `options` の `style` を使います。

### `EmbeddedCheckout`

[Checkout Session](https://docs.stripe.com/payments/checkout) を使うと、注文の合計を Stripe が計算します。必要なら、税金、送料、プロモーションコードも扱えます。`EmbeddedCheckout` は、Stripe の支払いページ全体を、自分のページの中に表示します。

```svelte
<script>
  import { loadStripe } from '@stripe/stripe-js';
  import { EmbeddedCheckout, EmbeddedCheckoutProvider } from 'svelte-third-parties/stripe';

  const stripe = loadStripe('pk_test_XYZ');

  let message = $state('');

  async function fetchClientSecret() {
    const response = await fetch('/checkout', { method: 'POST' });
    if (!response.ok) throw new Error('No session');
    return (await response.json()).clientSecret;
  }
</script>

<EmbeddedCheckoutProvider
  {stripe}
  options={{ fetchClientSecret }}
  onError={() => (message = '支払いページを読み込めませんでした。時間をおいてお試しください。')}
>
  <EmbeddedCheckout />
</EmbeddedCheckoutProvider>

<p role="alert">{message}</p>
```

セッションはサーバーで作ります。

```js
// src/routes/checkout/+server.js
import { error, json } from '@sveltejs/kit';
import Stripe from 'stripe';
import { STRIPE_SECRET_KEY } from '$env/static/private';
// 上の例と同じ、自分で用意する関数
import { findOrder, saveOrder } from '$lib/server/orders';

const stripe = new Stripe(STRIPE_SECRET_KEY);

export async function POST({ cookies, url }) {
  const order = await findOrder(cookies);
  let session =
    order.sessionId && (await stripe.checkout.sessions.retrieve(order.sessionId, { expand: ['payment_intent'] }));
  // 何日かかかる支払いは、セッションが完了したあとで失敗することがある。そのセッションでは、もう支払えない
  const failed = session?.status === 'complete' && session.payment_intent?.status === 'requires_payment_method';
  if (session?.status === 'complete' && !failed) error(409, 'この注文は完了しています');

  // 開いたセッションが 2 つあると両方で支払えるので、何度開いても同じものを使う。セッションは 1 日で終わる
  if (!session || session.status === 'expired' || failed) {
    session = await stripe.checkout.sessions.create(
      {
        ui_mode: 'embedded_page',
        mode: 'payment',
        line_items: [{ price: 'price_XYZ', quantity: 1 }],
        metadata: { order: order.id },
        return_url: `${url.origin}/thanks`
      },
      { idempotencyKey: `checkout-${order.sessionId || order.id}` }
    );
    await saveOrder({ ...order, sessionId: session.id });
  }
  return json({ clientSecret: session.client_secret });
}
```

この `ui_mode` の名前は、Stripe API のバージョン `2026-03-25.dahlia` 以降のものです。古い `stripe` パッケージが使うバージョンでは、`embedded` と `custom` になります。

支払いが済むと、Stripe が訪問者を `return_url` へ移動させます。代わりに `redirect_on_completion: 'never'` を指定すると、訪問者はページに残り、`options` の `onComplete` が実行されます。どちらの場合も、商品は、サーバーが [Webhook](https://docs.stripe.com/checkout/fulfillment) で `checkout.session.completed` を受け取り、`payment_status` が `unpaid` でないことを確かめてから渡してください。完了まで何日かかかる支払い方法では、あとから `checkout.session.async_payment_succeeded` か `checkout.session.async_payment_failed` が届きます。失敗したときは、もう一度支払ってもらってください。上のコードは、そのときに新しいセッションを作ります。

| `EmbeddedCheckoutProvider` の Prop | 説明                                                                                                                                                                                                                                   |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stripe`                           | 必須。`Elements` と同じです。                                                                                                                                                                                                          |
| `options`                          | 必須。`fetchClientSecret` か `clientSecret` と、`onComplete` などの[ページのハンドラー](https://docs.stripe.com/js/embedded_checkout/create)。どちらかがそろうとページを表示するので、それまでは `{ clientSecret: null }` を渡します。 |
| `onError`                          | Stripe を読み込めないとき、Stripe がセッションを受け付けないとき、`fetchClientSecret` が失敗したときに実行されます。指定しなければ、エラーはコンソールに出ます。                                                                       |

`EmbeddedCheckout` は `id` と `class` を受け取ります。

`clientSecret` か `stripe` を別のものにすると、ページを表示し直します。`fetchClientSecret` は、中身が同じでも新しい関数になりやすいので、変えても表示し直しません。エラーのあとでもう一度呼ぶには、プロバイダーを `{#key}` ブロックに入れてください。ハンドラーは最新のものが呼ばれますが、ページを表示したあとに加えたものは呼ばれません。

Stripe のページは、同時に 1 つしか表示できません。トランジションの途中などで重なったときは、前のものが消えるのを待ってから表示します。

### `CheckoutElementsProvider`

Checkout Session で、自分のフォームを使うためのものです。上のサーバーのコードで、`ui_mode` を `'elements'` にします。

```svelte
<script>
  import { browser } from '$app/environment';
  import { loadStripe } from '@stripe/stripe-js';
  import {
    CheckoutElementsProvider,
    ContactDetailsElement,
    PaymentElement
  } from 'svelte-third-parties/stripe/checkout';

  const stripe = loadStripe('pk_test_XYZ');
  // サーバーでページを描画するときは呼ばない
  const clientSecret = browser ? getClientSecret() : null;

  let message = $state('');
  let paying = $state(false);

  async function getClientSecret() {
    const response = await fetch('/checkout', { method: 'POST' });
    if (!response.ok) throw new Error('セッションがありません');
    return (await response.json()).clientSecret;
  }

  async function pay(checkout) {
    paying = true;
    message = '';
    try {
      const result = await checkout.confirm();
      if (result.type === 'error') message = result.error.message;
    } catch {
      message = '支払いに失敗しました。もう一度お試しください。';
    }
    paying = false;
  }
</script>

<CheckoutElementsProvider {stripe} options={{ clientSecret }}>
  {#snippet children(checkoutState)}
    {#if checkoutState.type === 'error'}
      <p role="alert">{checkoutState.error.message}</p>
    {:else}
      <form
        onsubmit={(event) => {
          event.preventDefault();
          pay(checkoutState.checkout);
        }}
      >
        <ContactDetailsElement />
        <PaymentElement />
        <button disabled={checkoutState.type !== 'success' || paying}>
          {checkoutState.checkout?.total.total.amount} を支払う
        </button>
      </form>
    {/if}
  {/snippet}
</CheckoutElementsProvider>

<p role="status">{message}</p>
```

支払いにはメールアドレスが要ります。`ContactDetailsElement` で入力してもらうか、セッションの `customer_email` か `checkout.updateEmail()` で渡してください。

| Prop       | 説明                                                                                                                                                                                                                                                                                                                                                             |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stripe`   | 必須。`Elements` と同じです。                                                                                                                                                                                                                                                                                                                                    |
| `options`  | 必須。`clientSecret` か、それを返す Promise を入れます。用意できるまでは `{ clientSecret: null }` を渡します。`appearance` を入れる `elementsOptions` など、[ほかの設定](https://docs.stripe.com/js/custom_checkout/init)も指定できます。`appearance` と `fonts` は、変えると Stripe に伝わります。`clientSecret` を別のものにすると、空の入力欄に作り直します。 |
| `onError`  | Stripe を読み込めないときや、Stripe がセッションを受け付けないときに実行されます。指定しなければ、エラーはコンソールに出ます。                                                                                                                                                                                                                                   |
| `children` | 中のコンポーネントで `useCheckoutElements()` が返すものと、同じオブジェクトを受け取ります。                                                                                                                                                                                                                                                                      |

このオブジェクトの `type` は、`loading`、`error`、`success` のどれかです。`success` のときは、`checkout` に[セッションの内容](https://docs.stripe.com/js/custom_checkout/session_object)と、それを変える関数が入ります。次の例では、セッションに `allow_promotion_codes: true` が要ります。

```svelte
<script>
  import { useCheckoutElements } from 'svelte-third-parties/stripe/checkout';

  const checkoutState = useCheckoutElements();

  let code = $state('');
  let message = $state('');

  async function apply() {
    const result = await checkoutState.checkout.applyPromotionCode(code);
    message = result.type === 'error' ? result.error.message : '';
  }
</script>

{#if checkoutState.type === 'success'}
  <p>合計: {checkoutState.checkout.total.total.amount}</p>
  <input bind:value={code} aria-label="プロモーションコード" />
  <button type="button" onclick={apply}>適用</button>
  <p role="alert">{message}</p>
{/if}
```

値は、この例のようにオブジェクトから読んでください。`const { checkout } = useCheckoutElements()` と書くと、最初の値のまま変わりません。

次の入力欄は、`svelte-third-parties/stripe/checkout` にあります。Prop は[ほかの入力欄](#stripe-の入力欄)と同じです。

| コンポーネント                                    | 表示するもの                                                                                                                                                                       |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PaymentElement`                                  | すべての支払い方法をまとめたフォーム                                                                                                                                               |
| `ExpressCheckoutElement`                          | Apple Pay や Google Pay などのボタン。`onConfirm` の中で `checkout.confirm({ expressCheckoutConfirmEvent: event })` を呼びます。ここでは、`onClick` と配送のハンドラーは使えません |
| `ContactDetailsElement`                           | メールアドレスの欄。初めから入れておくには、プロバイダーの `options` に `defaultValues: { email }` を渡します                                                                      |
| `BillingAddressElement`、`ShippingAddressElement` | 請求先と配送先の住所                                                                                                                                                               |
| `CurrencySelectorElement`                         | お店の通貨と訪問者の通貨の選択。プロバイダーの `options` に `adaptivePricing: { allowed: true }` が要ります                                                                        |
| `TaxIdElement`                                    | 会社の納税者番号の欄。`options` の `visibility` と、セッションの `tax_id_collection` が要ります                                                                                    |

### `@stripe/react-stripe-js` からの移行

| React                                                                                                                                 | Svelte                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `import { Elements } from '@stripe/react-stripe-js'`                                                                                  | `import { Elements } from 'svelte-third-parties/stripe'`                             |
| `import { loadStripe } from '@stripe/stripe-js'`                                                                                      | 同じ                                                                                 |
| `const stripe = useStripe()`                                                                                                          | 同じ。`stripe` の代わりに `stripe.current` を使います。`useElements` も同じです      |
| `<ElementsConsumer>`                                                                                                                  | `Elements` の中の `{#snippet children({ stripe, elements })}`                        |
| `className`                                                                                                                           | `class`                                                                              |
| `stripe` や `clientSecret` を変えても無視される                                                                                       | 入力欄を作り直します                                                                 |
| Stripe が受け付けない設定では、エラーが投げられる                                                                                     | `Elements` の `onError` が実行されます                                               |
| `Elements` の中の `<ShippingAddressElement>`                                                                                          | `<AddressElement options={{ mode: 'shipping' }}>`。元のものは、Stripe がなくしました |
| `import { … } from '@stripe/react-stripe-js/checkout'`                                                                                | `import { … } from 'svelte-third-parties/stripe/checkout'`                           |
| `const checkoutState = useCheckoutElements()`                                                                                         | 同じ。分割代入はせず、`checkoutState` から値を読みます                               |
| `useCheckout()`                                                                                                                       | `useCheckoutElements()`                                                              |
| `Elements` の中の `TaxIdElement`、`TermsElement`、`LinkSignupElement`、`CheckoutForm` など、Stripe にアカウントで有効にしてもらうもの | なし。Stripe の関数で作ってください                                                  |
| Issuing、開示情報、料金表のコンポーネント                                                                                             | なし                                                                                 |

## Calendly

`InlineWidget` は、[Calendly](https://calendly.com) の予約ページを自分のページの中に表示します。Calendly のスクリプトは使いません。予約ページは、表示領域に近づいたときに読み込まれます。

```svelte
<script>
  import { InlineWidget } from 'svelte-third-parties/calendly';

  let { data } = $props();
</script>

<InlineWidget
  url="https://calendly.com/your-name/30min"
  prefill={{ name: data.user.name, email: data.user.email }}
  style="height: 700px"
/>
```

Calendly 用のコンポーネントには、共通して次の prop があります。

| Prop             | 型             | 説明                                                                                                                                                     |
| ---------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `url`            | `string`       | 必須。予約ページかイベントタイプの `https` の URL。                                                                                                      |
| `prefill`        | `Prefill`      | あらかじめ入力しておく内容。`name`、`firstName`、`lastName`、`email`、`guests`、`customAnswers`（`a1` から `a10`）、`location`、`date`。                 |
| `pageSettings`   | `PageSettings` | `hideEventTypeDetails`、`hideLandingPageDetails`、`hideGdprBanner`、`backgroundColor`、`textColor`、`primaryColor`。色の変更には有料プランが必要です。   |
| `utm`            | `Utm`          | 予約に記録するキャンペーン。`utmSource`、`utmMedium`、`utmCampaign`、`utmContent`、`utmTerm`、`salesforce_uuid`。デフォルトは、自分のページの URL の値。 |
| `iframeTitle`    | `string`       | iframe のタイトル。デフォルトは `Calendly Scheduling Page`。                                                                                             |
| `LoadingSpinner` | `Component`    | 予約ページが読み込まれるまで表示するコンポーネント。                                                                                                     |

`InlineWidget` には、予約ページを囲む要素のための `class` と `style` もあります。高さのデフォルトは 630 ピクセルです。

- 氏名、メールアドレス、同席者、質問への回答は、メッセージで Calendly に渡します。iframe の URL には含まれません。ログイン後などに値が変わると、表示中の予約ページにも反映されます。ただし、Calendly は空の値を無視するため、消した値は表示中の入力欄に残ります。
- 電話番号のこともある `location` と、`date` は、URL に含まれます。この 2 つが変わると、予約ページは読み込み直されます。
- `hideGdprBanner` を使うと、訪問者は Cookie を選べなくなります。
- 内容に合わせて高さを変えるには、`onPageHeightResize` を使ってください。[Calendly のイベント](#calendly-のイベント)で説明しています。予約ページの読み込み中は、数ピクセルの高さも届きます。

### ポップアップ

`PopupButton` は、予約ページをポップアップで開くボタンです。`PopupWidget` は、ウィンドウの隅に浮かぶボタンです。どちらも、クリックするまで何も読み込みません。

```svelte
<script>
  import { PopupButton, PopupWidget } from 'svelte-third-parties/calendly';
</script>

<PopupButton url="https://calendly.com/your-name/30min" text="予約する" class="button" />
<PopupWidget url="https://calendly.com/your-name/30min" text="相談する" color="#0b5cff" />
```

| Prop        | コンポーネント | 型        | 説明                                                                                         |
| ----------- | -------------- | --------- | -------------------------------------------------------------------------------------------- |
| `text`      | 両方           | `string`  | ボタンの文字。`PopupButton` では必須。`PopupWidget` のデフォルトは `Schedule time with me`。 |
| `color`     | `PopupWidget`  | `string`  | ボタンの色。デフォルトは `#00a2ff`。                                                         |
| `textColor` | `PopupWidget`  | `string`  | 文字の色。デフォルトは `#ffffff`。                                                           |
| `branding`  | `PopupWidget`  | `boolean` | 「powered by Calendly」を加えます。                                                          |

`PopupButton` は、`class` や `disabled` などのほかの属性をボタンに渡します。`onclick` も実行するので、アクセス解析へのイベントの送信などに使えます。

自分で用意した要素からポップアップを開くには、`PopupModal` を使います。

```svelte
<script>
  import { PopupModal } from 'svelte-third-parties/calendly';

  let open = $state(false);
</script>

<button onclick={() => (open = true)}>予約する</button>
<PopupModal url="https://calendly.com/your-name/30min" bind:open />
```

訪問者がポップアップを閉じると、`onModalClose` が実行されます。閉じる方法は、Esc キー、外側のクリック、隅のボタンの 3 つです。

### Calendly のイベント

`useCalendlyEventListener` は、ページ内のすべての予約ページのイベントについて、ハンドラーを実行します。コンポーネントのトップレベルで呼び出してください。

```svelte
<script>
  import { InlineWidget, useCalendlyEventListener } from 'svelte-third-parties/calendly';

  useCalendlyEventListener({
    onEventScheduled: (event) => console.log(event.data.payload.invitee.uri)
  });
</script>

<InlineWidget url="https://calendly.com/your-name/30min" />
```

| ハンドラー              | 実行されるとき                                                                               |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| `onProfilePageViewed`   | イベントタイプの一覧が表示されたとき。                                                       |
| `onEventTypeViewed`     | イベントタイプが表示されたとき。                                                             |
| `onDateAndTimeSelected` | 日時が選ばれたとき。                                                                         |
| `onEventScheduled`      | 予約が完了したとき。`event.data.payload` に、`event` と `invitee` の `uri` が入ります。      |
| `onPageHeightResize`    | 予約ページの高さが変わったとき。`event.data.payload.height` は `1200px` のような文字列です。 |

予約の完了はブラウザが知らせるので、訪問者が偽ることもできます。商品の利用権を渡すなど、確かさが必要な処理には、サーバーで Calendly の [Webhook](https://developer.calendly.com/docs/api-guides/receive-data-from-scheduled-events-in-real-time-with-webhook-subscriptions) を使ってください。

### `react-calendly` からの移行

| React                                | Svelte                                                                                       |
| ------------------------------------ | -------------------------------------------------------------------------------------------- |
| `import { … } from 'react-calendly'` | `import { … } from 'svelte-third-parties/calendly'`                                          |
| `styles={{ height: '700px' }}`       | `style="height: 700px"`                                                                      |
| `className`                          | `class`。`InlineWidget` では、クラスで大きさを指定しないかぎり、デフォルトの大きさのままです |
| `rootElement`                        | 不要                                                                                         |
| `open={isOpen}` と `onModalClose`    | 同じ。`bind:open={isOpen}` も使えます                                                        |
| URL に載る氏名、メールアドレス、回答 | メッセージで渡します                                                                         |

## Cal.com

`Cal` は、[Cal.com](https://cal.com) の予約ページを自分のページの中に表示します。Cal.com のスクリプトと予約ページは、表示領域に近づいたときに読み込まれます。

```svelte
<script>
  import { Cal } from 'svelte-third-parties/cal';
</script>

<Cal
  calLink="your-name/30min"
  config={{ layout: 'month_view' }}
  ui={{ cssVarsPerTheme: { light: { 'cal-brand': '#0b5cff' }, dark: { 'cal-brand': '#7aa7ff' } } }}
/>
```

| Prop         | 型                          | 説明                                                                                                                                                                                                        |
| ------------ | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `calLink`    | `string`                    | 必須。リンクの `cal.com/` より後ろの部分。                                                                                                                                                                  |
| `config`     | `CalConfig`                 | `layout`（`month_view`、`week_view`、`column_view`）、`theme`（`light`、`dark`、`auto`）と、`name`、`email`、`notes`、`guests` など、あらかじめ入力しておく内容。変わると、予約ページは読み込み直されます。 |
| `ui`         | `CalUi`                     | 予約ページを表示したまま変えられる見た目。`theme`、`layout`、`hideEventTypeDetails`、`cssVarsPerTheme`。                                                                                                    |
| `onEvent`    | `(event: CalEvent) => void` | 予約ページでの出来事を受け取ります。[Cal.com のイベント](#calcom-のイベント)を見てください。                                                                                                                |
| `onError`    | `(error: Error) => void`    | コンテンツブロッカーなどで、スクリプトの読み込みに失敗したときに実行されます。代わりに予約ページへのリンクを表示してください。                                                                              |
| `namespace`  | `string`                    | [`getCalApi`](#ポップアップとそのほかの命令) で使う、この予約ページの名前。                                                                                                                                 |
| `calOrigin`  | `string`                    | 自分で運用する Cal.com のオリジン。例は `https://cal.example.com`。                                                                                                                                         |
| `embedJsUrl` | `string`                    | 自分で運用する Cal.com の `embed.js` の URL。1 ページで使えるのは 1 つだけで、最初に読み込まれたものがすべての予約ページに使われます。                                                                      |
| `initConfig` | `object`                    | Cal.com の `debug` と `uiDebug`。                                                                                                                                                                           |
| `nonce`      | `string`                    | スクリプト要素に付ける CSP の nonce。                                                                                                                                                                       |

`class` や `style` などのほかの属性は、予約ページを囲む要素に渡されます。

- `config` の値は、氏名やメールアドレスも含めて iframe の URL に入ります。Cal.com がそこから読み取るためです。
- 予約ページの高さは内容に合わせて変わります。広い画面では約 570 ピクセルで、コンポーネントがこの高さを確保します。スマートフォンでは 2,000 ピクセルを超えます。枠の中でスクロールさせるには、`style="height: 700px; overflow: auto"` を指定してください。

### ポップアップとそのほかの命令

`getCalApi` はスクリプトを読み込み、[Cal.com の命令](https://cal.com/help/embedding/embed-instructions)を受け取る関数を返します。`modal` を使うと、予約ページがポップアップで開きます。

```svelte
<script>
  import { getCalApi } from 'svelte-third-parties/cal';

  async function book() {
    try {
      const cal = await getCalApi({ namespace: 'popup' });
      cal('modal', { calLink: 'your-name/30min' });
    } catch {
      location.href = 'https://cal.com/your-name/30min';
    }
  }
</script>

<button onclick={book}>予約する</button>
```

この例では、クリックするまで何も読み込みません。`onMount` で `getCalApi` を呼ぶと、ページと一緒に読み込まれます。その後は、Cal.com の `data-cal-link` 属性も使えます。`floatingButton` は、ウィンドウの隅にボタンを追加します。ボタンはどのページに移っても残るので、ルートレイアウトで 1 回だけ追加してください。

```js
onMount(async () => {
  const cal = await getCalApi();
  cal('floatingButton', { calLink: 'your-name/30min', buttonText: '予約する' });
});
```

`getCalApi` には `namespace`、`embedJsUrl`、`nonce` を指定できます。スクリプトの読み込みに失敗すると reject され、次に呼んだときに読み込み直します。イベントハンドラー、`onMount`、`$effect` など、ブラウザで動く場所で呼んでください。

1 つの名前空間で同時に表示できる予約ページは 1 つです。イベントと見た目は、同じ名前空間にあるものすべてに共通します。`namespace` を指定しない場合、ページ内の 2 つ目の `Cal` には専用の名前空間が割り当てられます。ただし、Cal.com のスニペットや `cal('inline', …)` で追加した予約ページは数に入りません。同じ名前空間では `Cal` が空のままになるので、どちらかに `namespace` を指定してください。複数あるうちの 1 つに `getCalApi` を使うときは `namespace` を指定し、ポップアップには別の名前を付けてください。

### Cal.com のイベント

```svelte
<Cal
  calLink="your-name/30min"
  onEvent={(event) => {
    if (event.type === 'bookingSuccessfulV2') console.log(event.data.uid);
  }}
/>
```

| `event.type`                    | 実行されるとき                                                                               |
| ------------------------------- | -------------------------------------------------------------------------------------------- |
| `linkReady`                     | 予約ページが読み込まれたとき。                                                               |
| `linkFailed`                    | リンクが存在しないなどの理由で、表示できないとき。理由は `event.data.code` に入ります。      |
| `bookingSuccessfulV2`           | 予約が完了したとき。`event.data` に `uid`、`status`、`startTime`、`endTime` などが入ります。 |
| `rescheduleBookingSuccessfulV2` | 予約の日時が変更されたとき。                                                                 |
| `bookingCancelled`              | 予約が取り消されたとき。                                                                     |

すべてのイベントは [Cal.com の説明](https://cal.com/help/embedding/embed-events)にあります。ポップアップのイベントは、`getCalApi` が返す関数で `cal('on', { action: 'bookingSuccessfulV2', callback })` と書いて受け取ります。内容は `detail` に入ります。

予約の完了はブラウザが知らせるので、訪問者が偽ることもできます。商品の利用権を渡すなど、確かさが必要な処理には、サーバーで Cal.com の [Webhook](https://cal.com/help/webhooks) を使ってください。

### `@calcom/embed-react` からの移行

| React                                                           | Svelte                                                                                                                                                     |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `import Cal, { getCalApi } from '@calcom/embed-react'`          | `import { Cal, getCalApi } from 'svelte-third-parties/cal'`                                                                                                |
| `useEffect` の中の `getCalApi` と `cal('ui', …)`                | `ui` prop。スクリプトは表示領域に近づくまで読み込まれません。`onMount` で `getCalApi` を呼ぶ書き方も使えますが、ページと一緒に読み込まれます               |
| `cal('on', { action, callback })`                               | 同じ。`onEvent` prop も使えます。`onEvent` は `event.detail` の内容をすべてのイベントについて受け取るので、[`type` を確かめて](#calcom-のイベント)ください |
| `style={{ width: '100%', height: '100%', overflow: 'scroll' }}` | 不要                                                                                                                                                       |
| `className`                                                     | `class`                                                                                                                                                    |

## Typeform

`Widget` は、[Typeform](https://www.typeform.com) のフォームを自分のページの中に表示します。Typeform のスクリプトは使いません。フォームは、表示領域に近づいたときに読み込まれます。

```svelte
<script>
  import { Widget } from 'svelte-third-parties/typeform';
</script>

<Widget
  id="your-form-id"
  hidden={{ plan: 'pro' }}
  style="height: 600px"
  onSubmit={({ responseId }) => console.log(responseId)}
/>
```

ID は、フォームのアドレスの `/to/` より後ろの部分です。Typeform のフォームは、HTTPS のページと `localhost` でだけ表示されます。

### ポップアップのフォーム

`PopupButton` はフォームをウィンドウの中央に、`SliderButton` は端に開くボタンです。クリックするまでは何も読み込みません。

```svelte
<script>
  import { PopupButton, SliderButton } from 'svelte-third-parties/typeform';
</script>

<PopupButton id="your-form-id" class="button" autoClose={2000}>感想を送る</PopupButton>
<SliderButton id="your-form-id" position="left">問い合わせる</SliderButton>
```

フォームは Escape キーと角のボタンで閉じ、フォーカスは元のボタンに戻ります。幅が 480 ピクセル以下か、高さが 428 ピクセル未満のウィンドウでは、フォームが画面全体に広がります。

`Popover` はウィンドウの角に丸いボタンを、`Sidetab` は右端にタブを追加します。大きなウィンドウでは、フォームはページの横に開き、訪問者はページをそのまま使えます。

```svelte
<script>
  import { Popover } from 'svelte-third-parties/typeform';
</script>

<Popover id="your-form-id" tooltip="質問はありますか？" notificationDays={7} />
```

ルートレイアウトなどに 1 つだけ置いてください。ボタンは、ページの JavaScript が動き始めてから表示されます。

### 自動で開くフォーム

`open` を渡すと、4 種類のポップアップはどれも、コンポーネントが表示されるたびに 1 回だけ自動で開きます。

```svelte
<script>
  import { PopupButton } from 'svelte-third-parties/typeform';
</script>

<PopupButton id="your-form-id" open="scroll" openValue={60} preventReopenOnClose />
```

| `open`   | 開くとき                                           | `openValue`                                                                     |
| -------- | -------------------------------------------------- | ------------------------------------------------------------------------------- |
| `load`   | すぐ                                               | 使いません                                                                      |
| `time`   | 一定の時間がたったとき                             | ミリ秒                                                                          |
| `scroll` | 指定した位置か、ページの最後までスクロールしたとき | ページ全体に対する割合（%）。省略すると、最後までスクロールしたときだけ開きます |
| `exit`   | マウスがページの上端に向かって出ていくとき         | ウィンドウの上端からの距離（ピクセル）。`20` など                               |

- `PopupButton` と `SliderButton` は、`open` があって中身がないとき、ボタンを表示しません。
- ページを移動しても残るレイアウトに置いた場合は、サイトを読み込み直すまでに 1 回です。ページに置いた場合は、訪問者がそのページに戻るとまた開きます。`preventReopenOnClose` を指定すると、閉じたあとは開きません。
- 訪問者が先にフォームを開いたときは、自動では開きません。
- `Popover` と `Sidetab` は、ページで入力している訪問者からフォーカスを奪いません。残りの 2 つと、小さなウィンドウで開くフォームは、ページを覆い、フォーカスも移します。
- `exit` で開くのは、マウスかペンの動きだけです。タッチ画面に指で触れても開きません。

### フォームの prop

`Widget` の prop は次のとおりです。

| Prop              | 型                  | 説明                                                                                                         |
| ----------------- | ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `class`、`style`  | `string`            | フォームを囲む要素に付けます。高さのデフォルトは 500 ピクセルです。                                          |
| `width`、`height` | `number \| string`  | フォームを囲む要素の大きさ。数値の単位はピクセルです。                                                       |
| `autoResize`      | `boolean \| string` | 質問ごとの高さに合わせます。`"300,600"` のように書くと、高さの下限と上限をピクセルで指定できます。           |
| `fullScreen`      | `boolean`           | フォームでページ全体を覆います。                                                                             |
| `inlineOnMobile`  | `boolean`           | スマートフォンでもページの中に表示し続けます。指定しないと、開始画面のあとでフォームが画面全体に広がります。 |
| `lazy`            | `boolean`           | デフォルトは `true`。`false` にすると、すぐに読み込みます。                                                  |
| `autoFocus`       | `boolean`           | 準備ができたフォームにフォーカスを移します。フォームが主な内容のページでだけ使ってください。                 |
| `keepSession`     | `boolean`           | スマートフォンで画面全体に広がったフォームを閉じたあと、同じ質問から続けられるようにします。                 |

`PopupButton` と `SliderButton` の prop は次のとおりです。

| Prop              | コンポーネント | 型                 | 説明                                                                                       |
| ----------------- | -------------- | ------------------ | ------------------------------------------------------------------------------------------ |
| `class`、`style`  | 両方           | `string`           | ボタンに付けます。                                                                         |
| `buttonProps`     | 両方           | `object`           | ボタンのそのほかの属性。`onclick` も実行されます。                                         |
| `as`              | 両方           | `string`           | `button` の代わりに使う要素。`a` など。                                                    |
| `size`            | `PopupButton`  | `number`           | ウィンドウに対する大きさ（%）。デフォルトは `100` で、周りに 40 ピクセルの余白が残ります。 |
| `width`、`height` | `PopupButton`  | `number \| string` | ポップアップの大きさ。両方を指定したときに使われます。                                     |
| `position`        | `SliderButton` | `string`           | `right`（デフォルト）か `left`。                                                           |
| `width`           | `SliderButton` | `number \| string` | デフォルトは 800 ピクセル。                                                                |

`Popover` と `Sidetab` の prop は次のとおりです。

| Prop                                | コンポーネント | 型                           | 説明                                                                                                                                     |
| ----------------------------------- | -------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `width`、`height`                   | 両方           | `number \| string`           | フォームの大きさ。デフォルトは 400 と 580 ピクセルです。小さなウィンドウでは、収まるように縮みます。                                     |
| `buttonColor`                       | 両方           | `string`                     | ボタンの色。デフォルトは `#3a7685` です。アイコンと文字は、明るい色の上では黒、暗い色の上では白になります。                              |
| `customIcon`                        | 両方           | `string \| Snippet`          | 吹き出しの代わりに表示するもの。`https://`、`/`、`./` のどれかで始まる画像のアドレス、絵文字などの短い文字、またはスニペットを渡します。 |
| `buttonProps`                       | 両方           | `object`                     | ボタンのそのほかの属性。`Popover` の `aria-label` のデフォルトは `Open form` です。                                                      |
| `tooltip`                           | `Popover`      | `string \| Snippet`          | ボタンの横のメッセージ。訪問者がフォームを開くか、メッセージを閉じるまで表示します。                                                     |
| `notificationDays`                  | `Popover`      | `number`                     | ボタンに点を付けます。訪問者がフォームを開くと、指定した日数だけ表示しません。その期限は、ブラウザの `localStorage` に保存されます。     |
| `buttonText`                        | `Sidetab`      | `string \| Snippet`          | デフォルトは `Launch me`。                                                                                                               |
| `buttonTextColor`、`buttonTextSize` | `Sidetab`      | `string`、`number \| string` | 文字とアイコンの色と大きさ。                                                                                                             |
| `buttonWidth`、`buttonHeight`       | `Sidetab`      | `number \| string`           | 画面に見えるタブの幅と高さ。デフォルトの幅は 48 ピクセルで、高さは文字に合わせます。                                                     |
| `buttonAlign`                       | `Sidetab`      | `string`                     | フォームに対するタブの位置。`top`、`center`（デフォルト）、`bottom`。                                                                    |
| `top`、`bottom`                     | `Sidetab`      | `number \| string`           | フォームとウィンドウの上端、または下端との距離。デフォルトでは中央に表示します。                                                         |

`PopupButton`、`SliderButton`、`Popover`、`Sidetab` には、共通して次の prop があります。

| Prop                   | 型                  | 説明                                                                                                                                |
| ---------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `autoClose`            | `boolean \| number` | 送信のあとでフォームを閉じます。数値は閉じるまでのミリ秒で、最短は 500 です。                                                       |
| `keepSession`          | `boolean`           | フォームを閉じたあと、同じ質問から続けられるようにします。                                                                          |
| `open`、`openValue`    | `string`、`number`  | 上で説明したように、フォームを自動で開きます。                                                                                      |
| `preventReopenOnClose` | `boolean`           | 訪問者がフォームを閉じたら、ブラウザを終了するまで自動では開きません。自分のサイトに Cookie を保存します。                          |
| `respectOpenModals`    | `'all' \| 'same'`   | ほかのフォームがポップアップで開いている間は、自動では開きません。`all` はすべてのフォーム、`same` は同じ ID のフォームが対象です。 |

すべてのコンポーネントには、共通して次の prop があります。

| Prop                                | 型                       | 説明                                                                                                                                                                                     |
| ----------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                                | `string`                 | 必須。フォームの ID か、`https` で始まるアドレス全体。                                                                                                                                   |
| `region`                            | `'us' \| 'eu'`           | アカウントのデータがある地域。デフォルトは `us`。                                                                                                                                        |
| `domain`                            | `string`                 | フォームに使っている独自ドメイン。いま使っているものを渡してください。古いドメインでは別のアドレスへ転送され、hidden field が失われます。CSP でも両方の許可が必要になります。            |
| `hidden`                            | `Record<string, string>` | フォームの [hidden field](https://help.typeform.com/hc/en-us/articles/360052676612-using-hidden-fields) の値。                                                                           |
| `preselect`                         | `Record<string, string>` | 最初の質問の答えを選んでおきます。質問の参照名と、答えの参照名を渡します。                                                                                                               |
| `transitiveSearchParams`            | `boolean \| string[]`    | 自分のページの URL のパラメーターを hidden field として渡します。すべて渡すか、渡すものを配列で指定します。                                                                              |
| `tracking`                          | `Record<string, string>` | `utm_source` などのパラメーター。                                                                                                                                                        |
| `hubspot`                           | `boolean`                | HubSpot 用に、ページと訪問者の情報を hidden field に加えます。                                                                                                                           |
| `shareGaInstance`                   | `boolean \| string`      | フォームの Google アナリティクスで、自分のページと同じ訪問者として数えます。測定 ID が複数あるときは、使う ID を渡します。                                                               |
| `opacity`                           | `number`                 | 背景の不透明度。0 から 100。                                                                                                                                                             |
| `hideHeaders`、`hideFooter`         | `boolean`                | 長い質問の見出し、または進み具合とナビゲーションを隠します。                                                                                                                             |
| `disableScroll`、`noScrollbars`     | `boolean`                | スクロールで質問が切り替わらないようにします。または、スクロールバーを隠します。                                                                                                         |
| `noHeading`                         | `boolean`                | フォームの中で `h1` を使わないようにします。自分のページに `h1` があるときのデフォルトは `true` です。                                                                                   |
| `forceTouch`                        | `boolean`                | スマートフォンと同じ表示にします。                                                                                                                                                       |
| `redirectTarget`                    | `string`                 | 回答後の移動先を開く場所。`_parent`（デフォルト）と `_top` は自分のページから移動します。`_self` はフォームの中で開きます。`_blank` は新しいタブで開きますが、止めるブラウザもあります。 |
| `enableSandbox`                     | `boolean`                | テスト用。Typeform は回答を保存しません。                                                                                                                                                |
| `disableTracking`                   | `boolean`                | Typeform の計測を止めます。                                                                                                                                                              |
| `source`、`medium`、`mediumVersion` | `string`                 | Typeform の統計に載る、回答の流入元。`source` のデフォルトは自分のページのホスト名です。                                                                                                 |
| `iframeProps`                       | `object`                 | iframe の属性。`title` のデフォルトは `Typeform` です。`allow` のデフォルトでは、動画での回答のために、フォームがカメラとマイクの許可を求められます。                                    |

次のハンドラーも渡せます。

| ハンドラー            | 受け取る値                | 実行されるとき                                                                         |
| --------------------- | ------------------------- | -------------------------------------------------------------------------------------- |
| `onReady`             | `{ formId, isClosed }`    | フォームが表示されたとき。`isClosed` は、回答を受け付けていないことを示します。        |
| `onStarted`           | `{ formId, responseId }`  | 訪問者が最初の質問に答えたとき。                                                       |
| `onQuestionChanged`   | `{ formId, ref }`         | 別の質問に移ったとき。                                                                 |
| `onHeightChanged`     | `{ formId, ref, height }` | 質問の高さが変わったとき。Typeform は `autoResize` があるときだけ知らせます。          |
| `onSubmit`            | `{ formId, responseId }`  | 訪問者がフォームを送信したとき。                                                       |
| `onEndingButtonClick` | `{ formId, ref }`         | 最後の画面のボタンが押されたとき。このハンドラーを渡すと、ボタン自体は何も開きません。 |
| `onDuplicateDetected` | `{ formId }`              | 訪問者が、フォームで許された回数だけ回答し終えているとき。                             |
| `onClose`             | なし                      | ポップアップか、スマートフォンで画面全体に広がったフォームが閉じたとき。               |

- hidden field などの値が変わると、フォームは読み込み直されます。値が同じ新しいオブジェクトや、別のハンドラーを渡しても、読み込み直しません。
- hidden field は、フォームのページへのリクエストには含まれません。ただし、Typeform は回答と一緒に保存します。訪問者が書き換えられる値なので、確かさが必要な処理には使わないでください。
- `onSubmit` はブラウザが知らせるので、訪問者が偽ることもできます。確かさが必要な処理には、サーバーで Typeform の [Webhook](https://www.typeform.com/developers/webhooks/) を使ってください。
- `bind:this` で `refresh()` と `focus()` を呼び出せます。4 種類のポップアップには、`open()`、`close()`、`toggle()` もあります。

### `@typeform/embed-react` からの移行

| React                                         | Svelte                                                                              |
| --------------------------------------------- | ----------------------------------------------------------------------------------- |
| `import { … } from '@typeform/embed-react'`   | `import { … } from 'svelte-third-parties/typeform'`                                 |
| `style={{ height: '600px' }}`                 | `style="height: 600px"`                                                             |
| `className`                                   | `class`                                                                             |
| `embedRef={ref}` と `ref.current.open()`      | `bind:this={popup}` と `popup.open()`                                               |
| 開く処理を置き換える `buttonProps.onClick`    | `buttonProps` の `onclick` は、フォームが開く前に実行されます                       |
| `Widget` はすぐ読み込み、`lazy` で遅らせる    | `Widget` は表示領域に近づくまで待ちます。すぐ読み込むには `lazy={false}` を渡します |
| `Widget` に決まった高さがない                 | 高さを指定しなければ 500 ピクセル                                                   |
| `container`                                   | 不要                                                                                |
| `Popover` の幅と高さは 360 ピクセル以上       | `width` と `height` を指定しなければ、400 × 580 ピクセル                            |
| `customIcon`、`buttonText`、`tooltip` の HTML | スニペットを渡します。文字列は、そのまま文字として表示します                        |
| `buttonProps={{ ariaLabel }}`                 | `buttonProps={{ 'aria-label': … }}`                                                 |

## そのほかのスクリプト

`Script` は、専用のコンポーネントがないサービスのスクリプトを読み込みます。チャットや、ほかのアクセス解析などに使えます。使い方は [`next/script`](https://nextjs.org/docs/app/api-reference/components/script) と同じです。

```svelte
<script>
  import Script from 'svelte-third-parties/script';
</script>

<Script src="https://example.com/widget.js" data-site="ABCDEFGH" trigger="idle" />
```

| Prop       | 型                                   | 説明                                                                                                                          |
| ---------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `src`      | `string`                             | 必須。スクリプトの URL。                                                                                                      |
| `trigger`  | `'idle' \| 'interaction'`            | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。           |
| `strategy` | `'afterInteractive' \| 'lazyOnload'` | `next/script` での名前。`lazyOnload` は `trigger="idle"` と同じです。                                                         |
| `onLoad`   | `(event: Event) => void`             | スクリプトを読み込んだときに、1 回だけ呼ばれます。                                                                            |
| `onReady`  | `() => void`                         | スクリプトを読み込んだときと、そのあとの遷移でコンポーネントが表示されるたびに呼ばれます。                                    |
| `onError`  | `(event: Event) => void`             | コンテンツブロッカーなどで読み込みに失敗したときに呼ばれます。同じ URL の `Script` が次に表示されると、もう一度読み込みます。 |

`id`、`nonce`、`data-*` など、そのほかの属性は script 要素に渡されます。

- 複数のコンポーネントで使っても、同じ URL のスクリプトは 1 つのページで 1 回だけ読み込まれます。`integrity` を含む属性は、最初のコンポーネントのものが使われます。コンポーネントがなくなっても、スクリプトは残ります。
- 専用のコンポーネントがあるサービスでは、そのコンポーネントを使ってください。`Script` が先に同じ URL を読み込むと、専用のコンポーネントは、同意の既定値を含む初期設定を行いません。[自動広告](#自動広告)のための AdSense のスクリプトは例外です。
- 同じ URL のスクリプトをほかのコードがすでに追加している場合、`Script` は追加しません。このとき `onLoad` と `onReady` は、ページの読み込みが終わった時点で呼ばれます。そのスクリプトが読み込み中でも、失敗していても同じです。
- サービスのスニペットに、呼び出しをためておく関数などのインラインのコードもある場合は、そのコードを `$effect.pre` に書きます。スクリプトより先に実行されます。
- 訪問者の同意など、ほかの条件を待つには、`Script` を `{#if}` の中に置きます。

## 描画と Content Security Policy

`GoogleTagManager`、`GoogleAnalytics`、`MetaPixel`、`TikTokPixel`、`PlausibleProvider`、`UmamiAnalytics`、`FathomAnalytics`、`MatomoAnalytics`、`MatomoTagManager`、`MicrosoftClarity`、`CloudflareWebAnalytics`、`PostHogProvider`、`MixpanelProvider`、`Adsense`、`Script`、`Map`、`ReCAPTCHA`、`GoogleReCaptchaProvider`、`HCaptcha`、`HCaptchaProvider`、`Turnstile`、`GoogleLogin`、One Tap、`useGoogleLogin`、`PayPalOneTimePaymentButton`、`usePayPalOneTimePaymentSession`、PayPal のほかのボタンと関数、`PayPalCardFieldsProvider`、`useEligibleMethods`、`PayPalButtons`、Stripe の `Elements`、`CheckoutElementsProvider`、`EmbeddedCheckoutProvider`、`Cal` は、クライアント側でスクリプトを追加します。`csr = false` のページでは何も起こりません。`MapContainer` は、そこでは `placeholder` だけを表示します。Calendly と Typeform 用のコンポーネントも、そこでは予約ページやフォームを表示しません。`Tweet` と `InstagramEmbed` はリンクだけを表示します。

読み込まれたスクリプトは、次にページ全体が読み込まれるまで動き続けます。コンポーネントを置いていないルートでも同じです。たとえば Meta ピクセルは、そのルートへのクライアント側の遷移も数えます。一部のルートだけを計測するには、そのルートから出るリンクで、ページ全体を読み込み直してください。SvelteKit では、リンクに [`data-sveltekit-reload`](https://svelte.dev/docs/kit/link-options#data-sveltekit-reload) を付けます。

インラインスクリプトは出力しないので、このパッケージのために `script-src` へ `'unsafe-inline'` や nonce を加える必要はありません。使うコンポーネントに応じて、次のソースを許可してください。`'strict-dynamic'` を使っている場合、これらのコンポーネントの `script-src` のソースは不要です。ポリシーがすでに信頼しているアプリのスクリプトが、これらを追加するためです。

| コンポーネント                                                                                                                                                                                                                       | ディレクティブ                                        | ソース                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `GoogleTagManager`、`GoogleAnalytics`                                                                                                                                                                                                | `script-src`                                          | `https://www.googletagmanager.com`                                                                                                   |
| `MetaPixel`                                                                                                                                                                                                                          | `script-src`                                          | `https://connect.facebook.net`                                                                                                       |
| `MetaPixel`                                                                                                                                                                                                                          | `img-src`、`connect-src`                              | `https://www.facebook.com`                                                                                                           |
| `TikTokPixel`                                                                                                                                                                                                                        | `script-src`                                          | `https://analytics.tiktok.com`                                                                                                       |
| `TikTokPixel`                                                                                                                                                                                                                        | `connect-src`                                         | `https://analytics.tiktok.com https://analytics-ipv6.tiktokw.us`                                                                     |
| `PlausibleProvider`                                                                                                                                                                                                                  | `script-src`, `connect-src`                           | `https://plausible.io`                                                                                                               |
| `UmamiAnalytics`                                                                                                                                                                                                                     | `script-src`                                          | `https://cloud.umami.is`                                                                                                             |
| `UmamiAnalytics`                                                                                                                                                                                                                     | `connect-src`                                         | `https://gateway.umami.is`                                                                                                           |
| `FathomAnalytics`                                                                                                                                                                                                                    | `script-src`、`img-src`、`connect-src`                | `https://cdn.usefathom.com`                                                                                                          |
| `MatomoAnalytics`                                                                                                                                                                                                                    | `script-src`、`img-src`、`connect-src`                | `url` のホスト                                                                                                                       |
| `MatomoTagManager`                                                                                                                                                                                                                   | `script-src`、`img-src`、`connect-src`                | Matomo とコンテナのホスト、コンテナのタグに必要なホスト                                                                              |
| `MicrosoftClarity`                                                                                                                                                                                                                   | `script-src`                                          | `https://www.clarity.ms https://scripts.clarity.ms`                                                                                  |
| `MicrosoftClarity`                                                                                                                                                                                                                   | `connect-src`                                         | `https://*.clarity.ms`                                                                                                               |
| `MicrosoftClarity`                                                                                                                                                                                                                   | `img-src`                                             | `https://*.clarity.ms https://c.bing.com`                                                                                            |
| `CloudflareWebAnalytics`                                                                                                                                                                                                             | `script-src`                                          | `https://static.cloudflareinsights.com`                                                                                              |
| `CloudflareWebAnalytics`                                                                                                                                                                                                             | `connect-src`                                         | `https://cloudflareinsights.com`                                                                                                     |
| `PostHogProvider`                                                                                                                                                                                                                    | `script-src`、`connect-src`                           | `https://*.posthog.com`                                                                                                              |
| セッションの録画を使う `PostHogProvider`                                                                                                                                                                                             | `worker-src`                                          | `blob: data:`                                                                                                                        |
| `MixpanelProvider`                                                                                                                                                                                                                   | `connect-src`                                         | `https://*.mixpanel.com`                                                                                                             |
| `Script`                                                                                                                                                                                                                             | `script-src`                                          | `src` のホスト                                                                                                                       |
| `YouTubeEmbed`                                                                                                                                                                                                                       | `script-src`                                          | `https://www.youtube.com`                                                                                                            |
| `YouTubeEmbed`                                                                                                                                                                                                                       | `frame-src`                                           | `https://www.youtube-nocookie.com`                                                                                                   |
| `YouTubeEmbed`                                                                                                                                                                                                                       | `img-src`                                             | `https://i.ytimg.com data:`                                                                                                          |
| `VimeoEmbed`                                                                                                                                                                                                                         | `frame-src`                                           | `https://player.vimeo.com`                                                                                                           |
| `VimeoEmbed`                                                                                                                                                                                                                         | `img-src`                                             | `https://i.vimeocdn.com`                                                                                                             |
| `VimeoEmbed`                                                                                                                                                                                                                         | `connect-src`                                         | `https://vimeo.com`                                                                                                                  |
| `Tweet`                                                                                                                                                                                                                              | `script-src`、`frame-src`                             | `https://platform.twitter.com`                                                                                                       |
| `InstagramEmbed`                                                                                                                                                                                                                     | `frame-src`                                           | `https://www.instagram.com`                                                                                                          |
| `events` か `getPlayer()` を使う `VimeoEmbed`                                                                                                                                                                                        | `script-src`                                          | `https://player.vimeo.com`                                                                                                           |
| `GoogleMapsEmbed`                                                                                                                                                                                                                    | `frame-src`                                           | `https://www.google.com`                                                                                                             |
| `Map`, `PlaceAutocomplete`, `useAutocompleteSuggestions`, `useMapsLibrary`                                                                                                                                                           | `script-src`                                          | `https://*.googleapis.com https://*.gstatic.com blob:`                                                                               |
| `Map`, `PlaceAutocomplete`                                                                                                                                                                                                           | `img-src`                                             | `https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.googleusercontent.com data:`                          |
| `Map`, `PlaceAutocomplete`, `useAutocompleteSuggestions`, `useMapsLibrary`                                                                                                                                                           | `connect-src`                                         | `https://*.googleapis.com https://*.gstatic.com https://*.google.com data: blob:`                                                    |
| `Map`, `PlaceAutocomplete`                                                                                                                                                                                                           | `style-src`                                           | `'unsafe-inline' https://fonts.googleapis.com`                                                                                       |
| `Map`, `PlaceAutocomplete`                                                                                                                                                                                                           | `font-src`                                            | `https://fonts.gstatic.com`                                                                                                          |
| `Map`                                                                                                                                                                                                                                | `frame-src`                                           | `https://*.google.com`                                                                                                               |
| `Map`                                                                                                                                                                                                                                | `worker-src`                                          | `blob:`                                                                                                                              |
| `Map` のベクター地図                                                                                                                                                                                                                 | `script-src`                                          | `'wasm-unsafe-eval'`                                                                                                                 |
| `StaticMap`                                                                                                                                                                                                                          | `img-src`                                             | `https://maps.googleapis.com`                                                                                                        |
| `TileLayer`、`WMSTileLayer`、`ImageOverlay`                                                                                                                                                                                          | `img-src`                                             | `url`、`errorTileUrl`、`errorOverlayUrl` のホスト                                                                                    |
| `VideoOverlay`                                                                                                                                                                                                                       | `media-src`                                           | `url` のホスト                                                                                                                       |
| `MapContainer`、`Marker`                                                                                                                                                                                                             | `img-src`                                             | ピンのための `data:` と、自分で用意した画像のホスト                                                                                  |
| `ReCAPTCHA`、`GoogleReCaptchaProvider`                                                                                                                                                                                               | `script-src`                                          | `https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/`                                                               |
| `ReCAPTCHA`、`GoogleReCaptchaProvider`                                                                                                                                                                                               | `frame-src`                                           | `https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/`                                                          |
| `ReCAPTCHA`、`GoogleReCaptchaProvider`                                                                                                                                                                                               | `connect-src`                                         | `https://www.google.com/recaptcha/`                                                                                                  |
| `HCaptcha`、`HCaptchaProvider`                                                                                                                                                                                                       | `script-src`、`frame-src`、`style-src`、`connect-src` | `https://hcaptcha.com https://*.hcaptcha.com`                                                                                        |
| Calendly の `InlineWidget`、`PopupButton`、`PopupWidget`、`PopupModal`                                                                                                                                                               | `frame-src`                                           | `https://calendly.com`                                                                                                               |
| Typeform の `Widget`、`PopupButton`、`SliderButton`、`Popover`、`Sidetab`                                                                                                                                                            | `frame-src`                                           | `https://form.typeform.com`。`region="eu"` では `https://form.typeform.eu`。`domain` か、`id` にアドレス全体を渡すときは、そのホスト |
| `customIcon` に画像を渡した `Popover`、`Sidetab`                                                                                                                                                                                     | `img-src`                                             | 画像のホスト（別のホストにあるとき）                                                                                                 |
| `Turnstile`                                                                                                                                                                                                                          | `script-src`、`frame-src`                             | `https://challenges.cloudflare.com`                                                                                                  |
| `GoogleLogin`、`useGoogleOneTapLogin`、`useGoogleLogin`                                                                                                                                                                              | `script-src`                                          | `https://accounts.google.com/gsi/client`                                                                                             |
| `GoogleLogin`、`useGoogleOneTapLogin`                                                                                                                                                                                                | `frame-src`、`connect-src`                            | `https://accounts.google.com/gsi/`                                                                                                   |
| `GoogleLogin`、`useGoogleOneTapLogin`                                                                                                                                                                                                | `style-src`                                           | `'unsafe-inline' https://accounts.google.com/gsi/style`                                                                              |
| `GoogleLogin`                                                                                                                                                                                                                        | `img-src`                                             | `data:`                                                                                                                              |
| `PayPalProvider`                                                                                                                                                                                                                     | `script-src`、`connect-src`、`frame-src`              | `https://www.paypal.com`                                                                                                             |
| `environment="sandbox"` の `PayPalProvider`                                                                                                                                                                                          | `script-src`、`connect-src`、`frame-src`              | `https://www.sandbox.paypal.com https://www.paypal.com`                                                                              |
| PayPal Credit のボタン                                                                                                                                                                                                               | `img-src`                                             | `https://www.paypalobjects.com`                                                                                                      |
| `PayPalButtons`                                                                                                                                                                                                                      | `script-src`、`connect-src`、`frame-src`              | `https://www.paypal.com`。テストでは `https://www.sandbox.paypal.com` も必要                                                         |
| `PayPalButtons`                                                                                                                                                                                                                      | `img-src`                                             | `https://www.paypalobjects.com data:`                                                                                                |
| `PayPalButtons`                                                                                                                                                                                                                      | `style-src`                                           | `'unsafe-inline'`。`dataCspNonce` を渡すときは、その nonce                                                                           |
| Stripe の `Elements`、`CheckoutElementsProvider`、`EmbeddedCheckoutProvider`                                                                                                                                                         | `script-src`、`frame-src`                             | `https://js.stripe.com https://*.js.stripe.com`                                                                                      |
| Stripe の `Elements`、`CheckoutElementsProvider`、`EmbeddedCheckoutProvider`                                                                                                                                                         | `frame-src`、`connect-src`                            | `frame-src` に `https://hooks.stripe.com`、`connect-src` に `https://api.stripe.com`                                                 |
| Link を使う Stripe の `Elements`、`CheckoutElementsProvider`、`EmbeddedCheckoutProvider`                                                                                                                                             | `frame-src`、`connect-src`、`img-src`                 | `https://link.com https://*.link.com`                                                                                                |
| `Cal`、`getCalApi`                                                                                                                                                                                                                   | `script-src`、`frame-src`                             | `https://app.cal.com`                                                                                                                |
| `Cal`、`getCalApi`                                                                                                                                                                                                                   | `style-src`                                           | `'unsafe-inline'`                                                                                                                    |
| `YouTubeEmbed`、`VimeoEmbed`、`GoogleMapsEmbed`、色を指定した `PopupWidget`、`width` か `height` を使う `Widget` と `InstagramEmbed`、`containerStyles` を使う PayPal のカードの入力欄、`style` を文字列で渡すすべてのコンポーネント | `style-src-attr`                                      | `'unsafe-inline'`                                                                                                                    |

PostHog のアンケートは、スタイルをインラインで追加します。`style-src` に nonce を使っている場合は、`PostHogProvider` の `options` で渡してください。書き方は `prepare_external_dependency_stylesheet: (style) => { style.nonce = nonce; return style; }` です。PostHog に自分のプロキシを使う場合は、`*.posthog.com` の代わりにそのホストを許可します。Mixpanel の `*.mixpanel.com` も同じです。

[`createProxy`](#自分のドメインを通すアクセス解析) を使う場合、Plausible、Umami、PostHog、Mixpanel、Matomo に必要なのは、それぞれのホストではなく `'self'` です。Google のタグには、もとのホストに加えて `'self'` が必要です。`img-src` にも加えてください。

バージョン 5 の PayPal の SDK は、ページにインラインスクリプトを追加します。ブラウザに止められないように、`options` の `dataCspNonce` に nonce を渡してください。

`renderingType="VECTOR"` を指定した地図と、マップ ID でベクターに設定した地図は、ベクター地図になります。`'wasm-unsafe-eval'` がないと、地名などの文字が表示されません。`'strict-dynamic'` を使っている場合も必要です。[Google のガイド](https://developers.google.com/maps/documentation/javascript/content-security-policy)では `Map` に `'unsafe-eval'` が挙げられていますが、地図が使うものより広い許可です。`style-src` に nonce を使っている場合、Google は、ページの中で nonce の付いた最初の `<style>` かスタイルシートの `<link>` から nonce を取ります。どちらもなければ `<style nonce="…"></style>` を加えてください。このとき、`style` prop はブラウザに無視されます。`style-src-attr` に `'unsafe-inline'` を許可するか、地図の高さをクラスで指定してください。

`GoogleLogin` のボタンは、nonce を持つ最初の `<script>` からその値を受け取ります。`style-src` に nonce を使っている場合は、同じ値にして、`style-src-attr` に `'unsafe-inline'` を加えてください。加えないとボタンは押せますが、ロゴが表示されず、`width` も効きません。

`Adsense` について Google が対応しているのは、`script-src` に nonce と `'strict-dynamic'` を使う[厳格なポリシー](https://support.google.com/adsense/answer/16283098)だけです。広告が使うホストは変わっていくので、許可するホストの一覧はありません。

`gtmScriptUrl`、`gaScriptUrl`、`scriptUrl` を指定した場合は、その URL のホストを許可してください。Plausible や Umami の `src` を変えた場合は、そのホストを `script-src` と `connect-src` で許可します。`endpoint` や `hostUrl` を設定した場合は、`connect-src` にはそのホストを使います。Fathom の `url` を変えた場合は、`cdn.usefathom.com` の代わりにそのホストを許可します。自分で運用する Cal.com では、`embedJsUrl` のホストを `script-src` に、`calOrigin` のホストを `frame-src` に追加します。Stripe の `AddressElement` で自分の Google マップのキーを使う場合は、`script-src` と `connect-src` に `https://maps.googleapis.com` を追加します。`useRecaptchaNet` を使う場合は、`www.google.com` の代わりに `www.recaptcha.net` を許可します。TikTok は、地域やピクセルの設定によってほかのホストも使うことがあります。ブロックされた通信がないかを、ブラウザのコンソールで確かめてください。`Script` で読み込むスクリプトには、ほかのソースも必要になることがあります。各サービスのドキュメントを見てください。Google タグマネージャーや Google アナリティクスで設定したタグには、[それぞれのソース](https://developers.google.com/tag-platform/security/guides/csp)が必要です。

## `@next/third-parties` からの移行

コンポーネント、関数、prop の名前は同じです。まず import を書き換えます。

```diff
-import { GoogleAnalytics, sendGAEvent } from '@next/third-parties/google';
+import { GoogleAnalytics, sendGAEvent } from 'svelte-third-parties/google';
```

| Next.js                            | SvelteKit                                                                                                                                                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `app/layout.tsx`、`pages/_app.tsx` | `src/routes/+layout.svelte`                                                                                                                                                                                                     |
| `app/page.tsx`、`pages/index.tsx`  | `src/routes/+page.svelte`                                                                                                                                                                                                       |
| `onClick={…}`                      | `onclick={…}`                                                                                                                                                                                                                   |
| `'use client'`                     | 不要                                                                                                                                                                                                                            |
| `nonce`                            | 不要。[Content Security Policy](#描画と-content-security-policy) を見てください                                                                                                                                                 |
| `process.env.NEXT_PUBLIC_…`        | SvelteKit 3 では、`src/env.ts` で `public: true` を付けて宣言し、[`$app/env/public`](https://svelte.dev/docs/kit/environment-variables) から読み込む。SvelteKit 2 では `PUBLIC_` で始まる名前にして `$env/static/public` を使う |
| `window.dataLayer.push(…)`         | `sendGTMEvent(…)`。このパッケージは `window` に型を追加しません                                                                                                                                                                 |
| `import Script from 'next/script'` | `import Script from 'svelte-third-parties/script'`。[そのほかのスクリプト](#そのほかのスクリプト)を見てください                                                                                                                 |

次の点は動作が異なります。

- スクリプトのダウンロードは、ハイドレーション中に始まります。Next.js の App Router は、それより前にプリロードします。
- `GoogleTagManager` は、`dataLayer` のオブジェクトを `gtm.js` イベントより前に送ります。そのため、このイベントで動くタグから値を読めます。
- 埋め込みには、`data-ntpc` の付いた外側の要素がありません。`style` か、`class` とグローバル CSS で見た目を整えてください。
- `Script` には `beforeInteractive`、`worker`、`stylesheets` がなく、インラインのコードも書けません。アプリより先に実行するスクリプトは `src/app.html` に、スタイルシートは `<svelte:head>` に、インラインのコードは `$effect.pre` に書いてください。

## リポジトリ

https://github.com/oekazuma/svelte-third-parties
