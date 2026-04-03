import { initRubyVM } from "./init";
import { describe, test, expect } from "vitest"

describe("RubyVM#globals", () => {
  test("set/get/has/delete primitive values", async () => {
    const vm = await initRubyVM();
    vm.globals.set("answer", 42);
    expect(vm.globals.has("answer")).toBe(true);
    expect(vm.globals.get("answer")).toBe(42);
    expect(vm.eval("answer + 1").toString()).toBe("43");

    expect(vm.globals.delete("answer")).toBe(true);
    expect(vm.globals.has("answer")).toBe(false);
    expect(vm.globals.get("answer")).toBeUndefined();
    expect(vm.globals.delete("answer")).toBe(false);
  });

  test("set function and call from Ruby", async () => {
    const vm = await initRubyVM();
    vm.globals.set("sum", (a, b) => a + b);
    expect(vm.eval("sum(1, 2)").toString()).toBe("3");
    expect(vm.globals.has("sum")).toBe(true);
    expect(vm.globals.get("sum")(5, 7)).toBe(12);
  });

  test("overwrite function binding", async () => {
    const vm = await initRubyVM();
    vm.globals.set("sum", (a, b) => a + b);
    vm.globals.set("sum", (a, b) => a * b);
    expect(vm.eval("sum(3, 4)").toString()).toBe("12");
  });

  test("overwrite value/function across same name", async () => {
    const vm = await initRubyVM();
    vm.globals.set("x", 10);
    expect(vm.eval("x + 1").toString()).toBe("11");

    vm.globals.set("x", (n) => n * 2);
    expect(vm.eval("x(5)").toString()).toBe("10");
    expect(vm.globals.get("x")(6)).toBe(12);

    vm.globals.set("x", 9);
    expect(vm.eval("x + 1").toString()).toBe("10");
    expect(vm.globals.get("x")).toBe(9);
  });

  test("missing get/delete semantics", async () => {
    const vm = await initRubyVM();
    expect(vm.globals.get("missing")).toBeUndefined();
    expect(vm.globals.delete("missing")).toBe(false);
    expect(vm.globals.has("missing")).toBe(false);
  });

  test("name validation", async () => {
    const vm = await initRubyVM();
    expect(() => vm.globals.set("", 1)).toThrow(/non-empty string/);
    expect(() => vm.globals.get(1)).toThrow(/non-empty string/);
    expect(() => vm.globals.has(null)).toThrow(/non-empty string/);
    expect(() => vm.globals.delete(undefined)).toThrow(/non-empty string/);
  });

  test("Ruby block passed to injected JS function", async () => {
    const vm = await initRubyVM();
    vm.globals.set("invoke_with", (fn) => fn(21));
    expect(vm.eval("invoke_with { |n| n * 2 }").toString()).toBe("42");
  });

  test("Ruby proc passed as arg and invoked in JS", async () => {
    const vm = await initRubyVM();
    vm.globals.set("invoke_proc", (fn, value) => fn(value));
    expect(vm.eval("p = proc { |x| x + 10 }; invoke_proc(p, 5)").toString()).toBe("15");
  });

  test("JS function returns closure and Ruby calls closure repeatedly", async () => {
    const vm = await initRubyVM();
    vm.globals.set("make_counter", (start) => {
      let n = start;
      return () => {
        n += 1;
        return n;
      };
    });

    const result = vm.eval(`
      c = make_counter(10)
      [c.call, c.call, c.call]
    `);
    expect(result.toString()).toBe("[11, 12, 13]");
  });

  test("roundtrip closure Ruby proc -> JS wrapper -> Ruby call", async () => {
    const vm = await initRubyVM();
    vm.globals.set("wrap_proc", (fn) => {
      return (x) => fn(x + 1);
    });

    const result = vm.eval(`
      f = wrap_proc(proc { |n| n * 3 })
      f.call(4)
    `);
    expect(result.toString()).toBe("15");
  });

  test("error propagation across closure boundary", async () => {
    const vm = await initRubyVM();
    vm.globals.set("call_and_return", (fn) => fn());
    expect(() => vm.eval(`call_and_return(proc { raise "boom from ruby" })`)).toThrow("boom from ruby");

    vm.globals.set("raise_from_js", () => {
      throw new Error("boom from js");
    });
    expect(() => vm.eval("raise_from_js()")).toThrow("boom from js");
  });
});
