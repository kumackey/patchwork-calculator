---
name: patchwork-evaluation
description: パッチワーク（Patchwork）のパッチ評価ロジックとパッチデータの前提メモ。評価式／evaluation／Profit／Buttons/Cost／Profit/Time／重み（buttonCostWeightings）／残り収入回数／並び順・ソートを変えたい・直したいとき、src/Patch.ts のパッチを追加・修正・削除するとき、「なんでこのパッチが上位？」「評価おかしくない？」と聞かれたときに参照する。src/Patch.ts の評価ロジックやパッチデータを書き換える直前には必ず参照する。
---

# パッチ評価の前提

出典は作者の記事「強いパッチはどれか？」 https://bodoge.hoobby.net/games/patchwork/strategies/44084 。式の画面表示は `src/App.tsx` の Formula 欄。

## 式の意図

- 序盤は Buttons/Cost、終盤は Profit/Time で強さを測り、中盤は両方が高いものが強いという考え。`evaluation` は両者の Z スコアを残り収入回数に応じた重みで混ぜたもの（回数が多いほど Buttons/Cost 寄り）。
- 残り収入回数 = タイムボード上でこれから通過するボタン収入マスの数。マスは全部で9つなので 1〜9、初期値9がゲーム開始時。
- Buttons/Cost：序盤はボタン不足でパスが多いので、ボタンコストと時間コストをほぼ等価とみなして足す。サイズはキャッシュフローに効かないので無視。
- Profit：終盤はボタンが足りて買い続けられる前提で、配置で得る得点。式は BGG スレッド https://boardgamegeek.com/thread/1307009 由来。サイズ×2 の根拠は記事に書かれていない。
- キルトボードへの置きやすさはどの式も考慮しない（記事も認める限界）。
- 重みの値（`buttonCostWeightings`）の決め方は記事に無い。変えるときは根拠をユーザーに確認する。

## 変更時の注意

- `Patches` はゲームの全33枚（コミット「全パッチを作成」）。増減させるときは実物と照合する。
- パッチ名 `ボタンコスト-時間コスト(サイズ)+ボタン` は一覧の React key と、配置／戻すときの同一判定に使われる。重複させない（現状は33枚とも一意）。
- 式を変えたら `src/App.tsx` の Formula 欄も合わせる。
