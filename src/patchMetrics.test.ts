import { Patches } from "./Patch";
import { PATCH_METRICS, SORT_TYPES, sortPatches } from "./patchMetrics";

const names = (sortType: "evaluation" | "profit", times: 1 | 9) =>
  sortPatches(sortType, times, Patches)
    .slice(0, 5)
    .map((p) => p.name);

test("evaluation ソートはリファクタ前と同じ順になる", () => {
  expect(names("evaluation", 9)).toEqual([
    "0-3(6)+1",
    "7-2(6)+2",
    "7-6(4)+3",
    "5-4(5)+2",
    "3-6(6)+2",
  ]);
  expect(names("evaluation", 1)).toEqual([
    "2-1(6)+0",
    "1-2(6)+0",
    "1-2(5)+0",
    "0-3(6)+1",
    "7-1(5)+1",
  ]);
});

test("profit ソートはリファクタ前と同じ順になる", () => {
  expect(names("profit", 9)).toEqual([
    "8-6(6)+3",
    "10-5(6)+3",
    "7-6(4)+3",
    "10-4(5)+3",
    "3-6(6)+2",
  ]);
  expect(names("profit", 1)).toEqual([
    "1-4(7)+1",
    "0-3(6)+1",
    "5-3(8)+1",
    "2-3(7)+0",
    "1-5(6)+1",
  ]);
});

test("sortPatches は元の配列を変更しない", () => {
  const before = [...Patches];
  sortPatches("profit", 9, Patches);
  expect(Patches).toEqual(before);
});

test("指標は Profit, Btn/Cost, Profit/t, Eval の順で表示される", () => {
  expect(Object.values(PATCH_METRICS).map((m) => m.label)).toEqual([
    "Profit",
    "Btn/Cost",
    "Profit/t",
    "Eval",
  ]);
});

test("指標の値は Patch のメソッドと一致する", () => {
  const patch = Patches[0];
  expect(PATCH_METRICS.profit.value(patch, 5)).toBe(patch.profit(5));
  expect(PATCH_METRICS.buttonsPerCost.value(patch)).toBe(
    patch.buttonsPerCost(),
  );
  expect(PATCH_METRICS.profitPerTime.value(patch, 5)).toBe(
    patch.profitPerTime(5),
  );
  expect(PATCH_METRICS.evaluation.value(patch, 5)).toBe(
    patch.evaluation(5, Patches),
  );
});

test("ソートボタンは Evaluation, Profit の順", () => {
  expect(SORT_TYPES.map((s) => s.label)).toEqual(["Evaluation", "Profit"]);
});
