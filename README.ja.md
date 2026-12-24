<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/logo-dark.svg" />
  <img src=".github/logo.svg" alt="svelte-third-parties" width="512" />
</picture>

[![CI](https://github.com/oekazuma/svelte-third-parties/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/oekazuma/svelte-third-parties/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/svelte-third-parties)](https://www.npmjs.com/package/svelte-third-parties)
[![MIT](https://img.shields.io/npm/l/svelte-third-parties)](https://opensource.org/licenses/MIT)

[English](README.md) | **日本語**

Google アナリティクス、Google タグマネージャー、Meta ピクセル、TikTok ピクセル、YouTube、Vimeo、マーカーや図形も置ける Google マップ、reCAPTCHA、Calendly を効率よく読み込むコンポーネント集です。Svelte と SvelteKit のアプリに簡単に追加でき、表示の速さを保てます。

- Google タグマネージャー
- Google アナリティクス
- Meta ピクセル
- TikTok ピクセル
- YouTube の埋め込み
- Vimeo の埋め込み
- Google マップの埋め込み
- マーカー、クラスター、情報ウィンドウ、図形、独自のボタンを置ける、操作できる Google マップ
- 画像で表示する Google マップ
- Google reCAPTCHA（チェック欄、非表示型、点数で判定する型）
- Calendly の予約ページ（埋め込み、ポップアップ）
- そのほかのスクリプト（`next/script` と同じように使えるコンポーネント）

## AI エージェントでセットアップする

次のプロンプトを、Claude Code、Codex、Cursor などのエージェントに貼り付けてください。

```text
このプロジェクトに svelte-third-parties をセットアップしてください。

1. プロジェクトで使っているパッケージマネージャーで `svelte-third-parties` をインストールする。
2. `node_modules/svelte-third-parties/skills/svelte-third-parties/SKILL.md` を読み、その手順に従う。ファイルがなければ、代わりに https://raw.githubusercontent.com/oekazuma/svelte-third-parties/main/packages/svelte-third-parties/skills/svelte-third-parties/SKILL.md を読む。
3. Google アナリティクス、Google タグマネージャー、Meta ピクセル、TikTok ピクセル、YouTube、Vimeo、Google マップ、reCAPTCHA、Calendly、そのほかのサービスのどれが必要かを私に聞く。プロジェクト内で見つからない ID やキーも私に聞く。
```

手書きのスニペットの置き換えと、`@next/third-parties`、`next/script`、`@vis.gl/react-google-maps`、`react-google-recaptcha`、`react-google-recaptcha-v3`、`react-calendly` を使ったコードの移植も、エージェントが行います。

あとでイベントを追加するときなどのために、スキルをプロジェクトに残したい場合は `npx skills add oekazuma/svelte-third-parties` を実行してください。pnpm 12.11 以降では、代わりに [`pnpm approve`](https://pnpm.io/agent-skills) を使うと、パッケージに同梱のスキルがリンクされます。

## リンク

- [ドキュメント](https://github.com/oekazuma/svelte-third-parties/blob/main/packages/svelte-third-parties/README.ja.md)
- [コントリビューションガイド（英語）](https://github.com/oekazuma/svelte-third-parties/blob/main/CONTRIBUTING.md)

## ライセンス

[MIT](https://github.com/oekazuma/svelte-third-parties/blob/main/LICENSE.md)
