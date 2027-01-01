import { describe, expect, it } from "vitest";
import {
  evaluate,
  formula,
  LIST_LIMIT,
  PackError,
} from "../packages/rules/src/mods/formula.ts";
import { library, type Env } from "../packages/rules/src/mods/library.ts";
import { words } from "../packages/rules/src/mods/blocks.ts";

const table = (formulas: Record<string, string> = {}) =>
  ({ fuel: { left: 60_000 }, formulas }) as unknown as Env;
const work = (text: string, env = table()) =>
  evaluate(formula(text), {}, env, library);
/** The same formula wrapped around a start again and again. */
const nest = (start: string, times: number) =>
  "again(".repeat(times) + start + ")".repeat(times);

describe("卡包公式的大小上限", () => {
  it.each([
    ["一组接一组", "x => x + x", "range(1, 500)"],
    ["一组套一组", "x => [x, x]", "[1]"],
    ["记录套记录", "x => {a: x, b: x}", "[1]"],
    ["改记录", "x => put(put({}, 'a', x), 'b', x)", "[1]"],
    ["同样的来几个", "x => copies(x, 9)", "[1]"],
    ["文字接文字", "x => x + x", "'拓荒'"],
  ])("%s翻倍时停下", (_, again, start) => {
    const before = process.memoryUsage().heapUsed;
    expect(() => work(nest(start, 36), table({ again }))).toThrow(/太多|太长/);
    expect(process.memoryUsage().heapUsed - before).toBeLessThan(200e6);
  });
  it("平常的用法照旧", () => {
    expect(work(`range(1, ${LIST_LIMIT})`)).toHaveLength(LIST_LIMIT);
    expect(work("range(1, 300) + range(1, 300)")).toHaveLength(600);
    expect(work("[1, 2] + 3")).toEqual([1, 2, 3]);
    expect(work("'得 ' + 3 + ' 分'")).toBe("得 3 分");
    expect(work("map(range(1, 12), x => {id: x, of: [x, x]})")).toHaveLength(
      12,
    );
  });
  it("长文字也算工作量", () => {
    const env = table();
    words("拓".repeat(640), {}, env);
    expect(env.fuel.left).toBe(60_000 - 640);
  });
});
const env = () => table();
const run = (expr: string, x: unknown) =>
  evaluate(formula(expr), { x }, env(), library);
it("限制共享列表、记录与文字的展开量", () => {
  for (const [expr, start] of [
    ["x+x", [1]],
    ["x+x", "字"],
    ["[x,x]", 1],
    ["{a:x,b:x}", 1],
  ] as const) {
    let x: unknown = start;
    expect(() => {
      for (let i = 0; i < 36; i++) x = run(expr, x);
    }).toThrow(/太多|太长/);
  }
});
it("允许边界值，限制函数返回、拼接和模板，并为结果扣除预算", () => {
  expect(run("x+x", Array(300).fill(1))).toHaveLength(600);
  expect(run("x+x", "字".repeat(1000))).toHaveLength(2000);
  expect(() => run("copies(x,600)", "字".repeat(100))).toThrow(PackError);
  expect(() =>
    run("flat(x)", [Array(301).fill(1), Array(300).fill(2)]),
  ).toThrow(/太多/);
  expect(() => words("{x}{x}", { x: "字".repeat(1001) }, env())).toThrow(
    /太长/,
  );
  const e = env();
  evaluate(formula("copies(1,600)"), {}, e, library);
  expect(e.fuel.left).toBeLessThanOrEqual(59400);
});
