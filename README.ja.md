<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/logo-dark.svg" />
  <img src=".github/logo.svg" alt="svelte-third-parties" width="512" />
</picture>

[![CI](https://github.com/oekazuma/svelte-third-parties/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/oekazuma/svelte-third-parties/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/svelte-third-parties)](https://www.npmjs.com/package/svelte-third-parties)
[![MIT](https://img.shields.io/npm/l/svelte-third-parties)](https://opensource.org/licenses/MIT)

[English](README.md) | **日本語**

Google アナリティクス、Meta ピクセル、YouTube、Google マップなどの外部サービスを効率よく読み込むコンポーネント集です。Svelte と SvelteKit のアプリに簡単に追加でき、表示の速さを保てます。

- 計測と広告（Google アナリティクス、Google タグマネージャー、Meta ピクセル、TikTok ピクセル、Plausible、Umami、Fathom、Matomo、Microsoft Clarity、Cloudflare Web Analytics、PostHog、Mixpanel、Google AdSense）
- 動画と投稿（YouTube、Vimeo、X、Instagram）
- 地図（Google マップの埋め込み、画像、操作できる地図、住所の入力補完と、Leaflet の地図）
- フォーム、ログイン、支払い、予約（Google reCAPTCHA、hCaptcha、Cloudflare Turnstile、Google ログイン、PayPal、Stripe、Calendly、Cal.com、Typeform）
- そのほかのスクリプト（`next/script` と同じように使えるコンポーネント）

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

次のコマンドは、使うサービスと ID を質問し、パッケージのインストールからルートレイアウトへの追加まで行います。

```sh
npx sv add svelte-third-parties
```

対応しているサービスは[ドキュメント](https://github.com/oekazuma/svelte-third-parties/blob/main/packages/svelte-third-parties/README.ja.md#svelte-cli-でアクセス解析を追加する)を参照してください。

## リンク

- [ドキュメント](https://github.com/oekazuma/svelte-third-parties/blob/main/packages/svelte-third-parties/README.ja.md)
- [コントリビューションガイド（英語）](https://github.com/oekazuma/svelte-third-parties/blob/main/CONTRIBUTING.md)

## ライセンス

[MIT](https://github.com/oekazuma/svelte-third-parties/blob/main/LICENSE.md)
