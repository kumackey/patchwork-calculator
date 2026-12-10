---
name: deploy
description: このリポジトリのデプロイ・本番配信の仕組みと確認手順。デプロイ／リリース／本番反映／公開／Cloudflare Pages／GitHub Pages／gh-pages／_headers／public/ に置く静的ファイル（robots.txt・favicon・manifest・logo）／本番で 404 や index.html が返る、が出たら参照する。
---

# デプロイ

- 本番 `https://patchwork.kumackey.com` は **Cloudflare Pages** が配信。main への push で自動ビルド・デプロイされる（コミットの check-run「Cloudflare Pages」）。手動デプロイ手順は無い。
- 成果物は `pnpm build` の `dist/`。ルートの `index.html` から参照されないファイル（`robots.txt`、`favicon.ico`、`logo.png`、`manifest.json`、`_headers` など）は `public/` に置く。ルートに置くと `dist/` に入らず、本番では SPA フォールバックで `index.html` が返る。
- `public/_headers` は Cloudflare Pages のレスポンスヘッダー設定（CSP 等）。
- GitHub Pages（`gh-pages` ブランチ）は 2024 年の旧ビルドのままで本番ではない。そこへデプロイしない。

## 確認

- デプロイ結果: `gh api repos/kumackey/patchwork-calculator/commits/<sha>/check-runs --jq '.check_runs[]|[.name,.conclusion]|@tsv'`
- 本番の中身と型: `curl -sI https://patchwork.kumackey.com/<path>` で `content-type` を見る（`text/html` なら `public/` に入っていない）。
