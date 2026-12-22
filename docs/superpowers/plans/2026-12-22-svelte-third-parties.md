# svelte-third-parties 実装計画

設計は [2026-12-22-svelte-third-parties-design.md](../specs/2026-12-22-svelte-third-parties-design.md) にある。

## 全体の制約

- 開発環境とリリース方法は svelte-meta-tags に合わせる。
- 公開パッケージの実行時の依存は `lite-youtube-embed` だけにする。
- 純粋な関数は `packages/svelte-third-parties/tests` の Vitest で、コンポーネントは `tests/svelte-5` の Playwright で確かめる。
- Google への通信は、Playwright の中で空の応答に置き換える。

## タスク 1: GA / GTM

ファイルは `src/lib/google/` の `load-script.ts`、`ga.ts`、`gtm.ts`、`GoogleAnalytics.svelte`、`GoogleTagManager.svelte` とする。

- `loadScript(url: URL, nonce: string | undefined, init: () => void): void`
- `getDataLayer(name: string): unknown[]`
- `initGA(props: GoogleAnalyticsProps): void` と `sendGAEvent(...command: unknown[]): void`
- `initGTM(props: GoogleTagManagerProps): void` と `sendGTMEvent(data: object, dataLayerName?: string): void`

テストで確かめること

- dataLayer に `js`、`config` の順で `arguments` オブジェクトが積まれる
- GA を子の後ろに置いても、子の `onMount` で送ったイベントは `config` の後に積まれる
- 2 回マウントしても script は 1 つで、`config` も 1 回だけになる
- `dataLayerName`、`debugMode`、`nonce` が反映される
- 初期化前の `sendGAEvent` は警告だけを出す
- GTM の `dataLayer` が `gtm.js` イベントより先に積まれる
- GTM の `auth`、`preview`、相対パスの `gtmScriptUrl`、`nonce` が反映される

## タスク 2: YouTube / Maps

ファイルは `css-size.ts`、`maps-url.ts`、`YouTubeEmbed.svelte`、`GoogleMapsEmbed.svelte` とする。

- `cssSize(value: number | string | undefined): string | undefined`
- `mapsEmbedUrl(params: MapsEmbedParams): string`

テストで確かめること

- どのページも SSR で例外を出さず、GA / GTM の script とインラインの `onload` を出力しない
- `width="100%"` と `height={200}` が `100%` と `200px` になる
- 引用符を含む `playlabel` がそのまま表示される
- Maps の URL に、値を渡した引数だけが入る
- ハードロードでもクライアント遷移でも、`lite-youtube` がアップグレードされる
- `videoid` を変えると、新しい動画の要素に置き換わる

## タスク 3: 周辺

- `example` のデモで、ハードロードとクライアント遷移の両方をブラウザで見る
- tarball を SvelteKit アプリと素の Vite + Svelte アプリに入れてビルドする
- README、CONTRIBUTING、AGENTS、changeset を書く
- `vp run lint`、`vp run package`、`vp run check`、`vp run test` を通す
