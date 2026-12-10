---
name: dependency-update
description: このリポジトリで依存パッケージを更新するときの手順メモ。Dependabot アラート／Dependabot PR／脆弱性／GHSA／CVE／pnpm audit／セキュリティアップデート／依存更新・バージョンアップ／Bump／pnpm.overrides・override の追加・引き上げ・削除／推移的依存・間接依存／pnpm-lock.yaml の更新、「この脆弱性直して」「アラート消して」「依存上げといて」が出たら参照する。package.json の依存や pnpm-lock.yaml を書き換える直前には必ず参照する。
---

# 依存更新・脆弱性対応

pnpm 管理（npm 時代の `package-lock.json`・`npm audit fix` は使わない）。

## 調べる

- 未対応アラート: `gh api 'repos/kumackey/patchwork-calculator/dependabot/alerts?state=open' --jq '.[] | [.number, .dependency.package.name, .dependency.relationship, .security_advisory.ghsa_id, .security_vulnerability.first_patched_version.identifier] | @tsv'`
- 経路: `pnpm why <pkg>`。ローカル確認: `pnpm audit`

## 直し方（上から順に検討）

1. **lockfile のみ**：親の semver 範囲内に修正版があれば `package.json` は触らない（js-yaml、source-map-js）。
2. **直接依存を上げる**：引き込んでいる vite・vitest 等の新版で直るならその範囲を上げる。メジャー移行で丸ごと消えることもある（vite 6→8 で esbuild 除去）。
3. **`pnpm.overrides`**：それでも直らない推移的依存だけ `"<pkg>": "^<修正版>"`（キャレット付き下限）で足す・引き上げる（undici・postcss・terser）。未使用の optional peer は override で lockfile から外れることがあるので、ビルド成果物が変わらないことを確かめて本文に書く。

`pnpm-workspace.yaml` の `minimumReleaseAge: 1440` により公開から 1 日未満の版は解決できない。修正版が出たばかりなら 1 日待つ（急ぐなら `minimumReleaseAgeExclude` に一時的に足し、後で外す）。

依存ツリーから消えた override（`pnpm why` が空）は削除し、`pnpm.onlyBuiltDependencies` の不要エントリも一緒に消す。

## 確認

CI と同じ `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm test` → `pnpm build`、最後に `pnpm audit`。

## コミットメッセージ

- 日本語。件名は `<pkg> の脆弱性(Dependabot #<番号>)対応のため <版> に更新` か `<pkg> の override を ^<版> に設定し脆弱性(GHSA-xxxx)に対応`。アラート番号か GHSA ID を必ず入れる。
- 本文に、どの直接依存経由か・何の脆弱性か・直し方を選んだ理由を書く。アドバイザリが複数なら GHSA を箇条書き。
