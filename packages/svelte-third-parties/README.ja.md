# svelte-third-parties

[English](https://github.com/oekazuma/svelte-third-parties/blob/main/packages/svelte-third-parties/README.md) | **日本語**

Google アナリティクス、Google タグマネージャー、YouTube、Google マップを効率よく読み込むコンポーネント集です。Svelte と SvelteKit のアプリに簡単に追加でき、表示の速さを保てます。

## AI エージェントでセットアップする

次のプロンプトを、Claude Code、Codex、Cursor などのエージェントに貼り付けてください。

```text
このプロジェクトに svelte-third-parties をセットアップしてください。

1. プロジェクトで使っているパッケージマネージャーで `svelte-third-parties` をインストールする。
2. `node_modules/svelte-third-parties/skills/svelte-third-parties/SKILL.md` を読み、その手順に従う。ファイルがなければ、代わりに https://raw.githubusercontent.com/oekazuma/svelte-third-parties/main/packages/svelte-third-parties/skills/svelte-third-parties/SKILL.md を読む。
3. Google アナリティクス、Google タグマネージャー、YouTube、Google マップのどれが必要かを私に聞く。プロジェクト内で見つからない ID やキーも私に聞く。
```

手書きの Google のスニペットの置き換えと、`@next/third-parties` を使ったコードの移植も、エージェントが行います。

あとでイベントを追加するときなどのために、スキルをプロジェクトに残したい場合は `npx skills add oekazuma/svelte-third-parties` を実行してください。pnpm 12.11 以降では、代わりに [`pnpm approve`](https://pnpm.io/agent-skills) を使うと、パッケージに同梱のスキルがリンクされます。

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

| Prop             | 型                                   | 説明                                                                                                                                  |
| ---------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `gtmId`          | `string`                             | GTM のコンテナ ID。通常は `GTM-` で始まります。`gtmScriptUrl` を指定しない場合は必須です。                                            |
| `gtmScriptUrl`   | `string`                             | GTM のスクリプトの URL。サーバーサイドタグや Google tag gateway で使います。既定値は `https://www.googletagmanager.com/gtm.js` です。 |
| `dataLayer`      | `Record<string, unknown>`            | コンテナの読み込み前にデータレイヤーへ送るオブジェクト。                                                                              |
| `dataLayerName`  | `string`                             | データレイヤーの名前。既定値は `dataLayer` です。`gtmScriptUrl` の `l` パラメーターより優先されます。                                 |
| `auth`           | `string`                             | 環境用スニペットの `gtm_auth` パラメーターの値。                                                                                      |
| `preview`        | `string`                             | 環境用スニペットの `gtm_preview` パラメーターの値。                                                                                   |
| `defaultConsent` | `DefaultConsent \| DefaultConsent[]` | 訪問者が選ぶまでの同意の状態。[同意モード](#同意モード)を見てください。                                                               |
| `onBeforeStart`  | `(gtag) => void`                     | 同意のコマンドのあと、ほかのすべてのコマンドより前に実行されます。`gtag('set', 'url_passthrough', true)` などのコマンドに使います。   |
| `trigger`        | `'idle' \| 'interaction'`            | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。                   |
| `nonce`          | `string`                             | script 要素の CSP nonce。                                                                                                             |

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
| `gaScriptUrl`    | `string`                             | `gtag.js` の URL。サーバーサイドタグや Google tag gateway で使います。既定値は `https://www.googletagmanager.com/gtag/js` です。                                                                                   |
| `dataLayerName`  | `string`                             | データレイヤーの名前。既定値は `dataLayer` です。                                                                                                                                                                  |
| `debugMode`      | `boolean`                            | [デバッグモード](https://support.google.com/analytics/answer/7201382)を有効にします。                                                                                                                              |
| `config`         | `Record<string, unknown>`            | `send_page_view` や `user_id` など、[`config` コマンドのフィールド](https://developers.google.com/analytics/devguides/collection/ga4/reference/config)。コンポーネントが最初に表示されるときに一度だけ使われます。 |
| `defaultConsent` | `DefaultConsent \| DefaultConsent[]` | 訪問者が選ぶまでの同意の状態。[同意モード](#同意モード)を見てください。                                                                                                                                            |
| `onBeforeStart`  | `(gtag) => void`                     | 同意のコマンドのあと、ほかのすべてのコマンドより前に実行されます。`gtag('set', 'url_passthrough', true)` などのコマンドに使います。                                                                                |
| `trigger`        | `'idle' \| 'interaction'`            | スクリプトの読み込みを遅らせます。[スクリプトの読み込みを遅らせる](#スクリプトの読み込みを遅らせる)を見てください。                                                                                                |
| `nonce`          | `string`                             | script 要素の CSP nonce。                                                                                                                                                                                          |

同意バナーなど、ほかのスニペットがすでに `window.gtag` を定義している場合は、そのスニペットと同じデータレイヤー名を使ってください。`GoogleAnalytics` は既存の関数を上書きしません。ページを開いたまま `dataLayerName` を変えると、新しいデータレイヤーは空の状態で始まります。そのスニペットの同意コマンドを、もう一度送ってください。

## スクリプトの読み込みを遅らせる

`GoogleAnalytics` と `GoogleTagManager` は、ハイドレーション中にスクリプトを読み込みます。ページの表示を優先したいときは `trigger` を指定します。

```svelte
<GoogleAnalytics gaId="G-XYZ" trigger="idle" />
```

| 値            | スクリプトを読み込むとき                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `idle`        | ページの読み込みが終わり、ブラウザの手が空いたとき。`requestIdleCallback` がないブラウザでは、ページの読み込みの直後。 |
| `interaction` | 訪問者が初めてポインターを動かすか、タップ、スクロール、キー入力をしたとき。                                           |

コマンドは、コンポーネントが最初に表示されるときに、その時点の prop で送られます。そのあとに送ったイベントは、スクリプトの読み込みを待ちます。読み込みの前に離れた訪問者は計測されません。`interaction` では、ページを見ただけの訪問者もこれに含まれます。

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

## 描画と Content Security Policy

`GoogleTagManager` と `GoogleAnalytics` は、クライアント側でスクリプトを追加します。`csr = false` のページでは何も起こりません。

インラインスクリプトは出力しないので、このパッケージのために `script-src` へ `'unsafe-inline'` や nonce を加える必要はありません。使うコンポーネントに応じて、次のソースを許可してください。`'strict-dynamic'` を使っている場合、`GoogleTagManager` と `GoogleAnalytics` のソースは不要です。ポリシーがすでに信頼しているアプリのスクリプトが、これらを追加するためです。

| コンポーネント                        | ディレクティブ   | ソース                             |
| ------------------------------------- | ---------------- | ---------------------------------- |
| `GoogleTagManager`、`GoogleAnalytics` | `script-src`     | `https://www.googletagmanager.com` |
| `YouTubeEmbed`                        | `script-src`     | `https://www.youtube.com`          |
| `YouTubeEmbed`                        | `frame-src`      | `https://www.youtube-nocookie.com` |
| `YouTubeEmbed`                        | `img-src`        | `https://i.ytimg.com data:`        |
| `GoogleMapsEmbed`                     | `frame-src`      | `https://www.google.com`           |
| `YouTubeEmbed`、`GoogleMapsEmbed`     | `style-src-attr` | `'unsafe-inline'`                  |

`gtmScriptUrl` や `gaScriptUrl` を指定した場合は、その URL のホストを許可してください。Google タグマネージャーや Google アナリティクスで設定したタグには、[それぞれのソース](https://developers.google.com/tag-platform/security/guides/csp)が必要です。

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

次の点は動作が異なります。

- スクリプトのダウンロードは、ハイドレーション中に始まります。Next.js の App Router は、それより前にプリロードします。
- `GoogleTagManager` は、`dataLayer` のオブジェクトを `gtm.js` イベントより前に送ります。そのため、このイベントで動くタグから値を読めます。
- 埋め込みには、`data-ntpc` の付いた外側の要素がありません。`style` か、`class` とグローバル CSS で見た目を整えてください。

## リポジトリ

https://github.com/oekazuma/svelte-third-parties
