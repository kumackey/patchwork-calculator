import { Patch, Patches } from "./Patch";

// カタログ Patches のデータが満たすべき不変条件。
// 型では表せない条件（一意性・値の範囲）をここで固定する。
describe("パッチカタログの不変条件", () => {
  test("パッチは 33 枚", () => {
    expect(Patches).toHaveLength(33);
  });

  test("name は一意（React の key と配置済み判定に使われる）", () => {
    const names = Patches.map((patch) => patch.name);
    expect(new Set(names).size).toBe(names.length);
  });

  test.each(
    Patches,
  )("$name: timeCost は 1 以上の整数（Profit/Time の分母）", (patch) => {
    expect(Number.isInteger(patch.timeCost)).toBe(true);
    expect(patch.timeCost).toBeGreaterThanOrEqual(1);
  });

  test.each(
    Patches,
  )("$name: buttonCost と buttons は 0 以上の整数", (patch) => {
    expect(Number.isInteger(patch.buttonCost)).toBe(true);
    expect(patch.buttonCost).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(patch.buttons)).toBe(true);
    expect(patch.buttons).toBeGreaterThanOrEqual(0);
  });

  test.each(Patches)("$name: 形は空でなく、ボタンはマスの数以下", (patch) => {
    expect(patch.size).toBeGreaterThanOrEqual(1);
    expect(patch.buttons).toBeLessThanOrEqual(patch.size);
  });
});

describe("Patch", () => {
  const patch = new Patch({
    shape: [
      [true, true, false, false, false],
      [false, true, true, false, false],
      [false, false, false, false, false],
    ],
    buttonCost: 3,
    timeCost: 2,
    buttons: 1,
  });

  test("size は true のマスの数", () => {
    expect(patch.size).toBe(4);
  });

  test("name は buttonCost-timeCost(size)+buttons", () => {
    expect(patch.name).toBe("3-2(4)+1");
  });
});
