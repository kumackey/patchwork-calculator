# Patchwork Calculator

ボードゲーム「パッチワーク」の各パッチのコスト効率を確認するツール。
キルトボードを省いた簡易ルールで、人・CPU 同士の対戦をシミュレートすることもできる。

https://patchwork.kumackey.com/

## 開発

```bash
pnpm install
pnpm start   # ローカルで起動
pnpm test    # テスト (Vitest)
pnpm lint    # リント (Biome)
pnpm check   # リント + フォーマット + import 整理 (--write)
pnpm build   # 型チェック + ビルド
```
