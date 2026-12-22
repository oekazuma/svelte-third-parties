# svelte-third-parties 設計

## 目的

`@next/third-parties/google` と同じ使い勝手で、Google のサードパーティを Svelte 5 / SvelteKit から効率よく読み込めるようにする。

## 公開する API

`svelte-third-parties/google` から次を export する。props の名前は本家に揃える。

| 名前               | 役割                                   |
| ------------------ | -------------------------------------- |
| `GoogleAnalytics`  | gtag.js を読み込み、GA4 を初期化する   |
| `GoogleTagManager` | GTM コンテナを読み込む                 |
| `YouTubeEmbed`     | `lite-youtube-embed` で動画を埋め込む  |
| `GoogleMapsEmbed`  | Maps Embed API の iframe を描画する    |
| `sendGAEvent`      | GA の dataLayer に gtag コマンドを積む |
| `sendGTMEvent`     | GTM の dataLayer にオブジェクトを積む  |

peer dependency は `svelte ^5` だけにする。`$app/*` は import せず、SvelteKit なしの Svelte でも動くようにする。

## GA / GTM

- 初期化は `$effect.pre` で行う。サーバーでは走らず、子孫の `onMount` より先に終わる。
- 外部スクリプトは `document.createElement('script')` で追加する。インラインスクリプトは出力しない。
- 同じ URL の script が文書にあれば、初期化も読み込みもしない。
- gtag コマンドは `arguments` オブジェクトのまま積む。配列は gtag.js に無視される。
- `csr = false` のページは対象外とする。

## YouTube / Maps

- `third-party-capital` には依存せず、要素をテンプレートに直接書く。
- `lite-youtube-embed` は npm の依存にする。`HTMLElement` を継承するため、クライアントで動的に import する。
- `lite-youtube` は属性の変更を監視しない。属性が変わったら要素を作り直す。
- Safari は、定義前にテンプレートから複製した要素をアップグレードしない。import の後に `customElements.initialize` を呼ぶ。
- Maps の iframe には属性を spread しない。Svelte がインラインの `onload` を出力し、厳しい CSP に違反するため。

## 本家と変える挙動

- 幅と高さは、数値なら px、`100%` などの文字列ならそのまま使う。
- GTM の `dataLayer` は `gtm.js` イベントより先に積む。
- GA の `dataLayerName` を、gtag.js の `l` パラメータにも渡す。
- `Window` の型は拡張しない。
- Maps は `directions` と `streetview` の引数も受け取る。
- 本家の利用状況を測る `performance.mark` は入れない。

## 検討した方法

| 方法                                         | 判断                                                                         |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| クライアントで script を追加する             | 採用。CSP に `unsafe-inline` が要らず、エスケープの問題も起きない            |
| `<svelte:head>` にインラインスクリプトを出す | 不採用。CSP の nonce が必要で、SvelteKit はコンポーネントに nonce を渡せない |
| `third-party-capital` を使う                 | 不採用。属性値をエスケープせず、CDN の `@master` を読む                      |

## 開発環境とリリース

svelte-meta-tags の構成に合わせる。svelte-zukan が素の Vite を使うのは Vite プラグインだからで、コンポーネント集には当てはまらない。

- Vite+（`vp`）で、ビルド、単体テスト、lint、整形を行う。
- e2e テストは `tests/svelte-5` の Playwright で行い、`example` を CI でビルドする。
- Changesets と `release.yml` で npm に公開する。
- 依存の更新は Renovate に任せる。

## 対象外

- ドキュメントサイト
- npm への公開と、公開に必要な npm 側の設定
- 既存の PR とブランチの整理
