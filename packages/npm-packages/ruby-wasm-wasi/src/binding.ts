import { RubyJsRubyRuntime } from "./bindgen/interfaces/ruby-js-ruby-runtime.js";
import * as RbAbi from "./bindgen/legacy/rb-abi-guest.js";
import { data_view, Slab, to_uint32, utf8_encode, UTF8_ENCODED_LEN } from "./bindgen/legacy/intrinsics.js";

/**
 * This interface bridges between the Ruby runtime and the JavaScript runtime
 * and defines how to interact with underlying import/export functions.
 */
export interface Binding {
  rubyShowVersion(): void;
  rubyInit(args: string[]): void;
  rubyInitLoadpath(): void;
  rbEvalStringProtect(str: string): [RbAbiValue, number];
  rbFuncallvProtect(recv: RbAbiValue, mid: RbAbi.RbId, args: RbAbiValue[]): [RbAbiValue, number];
  rbIntern(name: string): RbAbi.RbId;
  rbErrinfo(): RbAbiValue;
  rbClearErrinfo(): void;
  rstringPtr(value: RbAbiValue): string;
  rbVmBugreport(): void;
  rbGcEnable(): boolean;
  rbGcDisable(): boolean;
  rbSetShouldProhibitRewind(newValue: boolean): boolean;

  rbEvalStringProtectAsync(code: string): Promise<[RbAbiValue, number]>;
  rbFuncallvProtectAsync(recv: RbAbiValue, mid: RbAbi.RbId, args: RbAbiValue[]): Promise<[RbAbiValue, number]>;

  setInstance(instance: WebAssembly.Instance): Promise<void>;
  addToImports(imports: WebAssembly.Imports): void;
}

// Low-level opaque representation of a Ruby value.
export interface RbAbiValue {}

interface _RbAbiGuestPrivate {
  _exports: WebAssembly.Exports;
  _resource0_slab: Slab;
}

interface _WebAssemblyPrivate {
  promising(fn: (...args: any[]) => any): (...args: any[]) => Promise<any>;
}

export class LegacyBinding extends RbAbi.RbAbiGuest implements Binding {
  jspiPromising: ((fn: (...args: any[]) => any) => (...args: any[]) => Promise<any>) | undefined;

  async setInstance(instance: WebAssembly.Instance): Promise<void> {
    await this.instantiate(instance);
  }

  async rbEvalStringProtectAsync(code: string): Promise<[RbAbiValue, number]> {
    const self = this as unknown as _RbAbiGuestPrivate;
    const wasm = WebAssembly as unknown as _WebAssemblyPrivate;
    const memory = self._exports.memory;
    const realloc = self._exports["cabi_realloc"];
    const ptr0 = utf8_encode(code, realloc, memory);
    const len0 = UTF8_ENCODED_LEN;
    const ret = await wasm.promising(
      self._exports['rb-eval-string-protect: func(str: string) -> tuple<handle<rb-abi-value>, s32>'] as (...args: any[]) => any
    )(ptr0, len0);
    return [self._resource0_slab.remove(data_view(memory).getInt32(ret + 0, true)), data_view(memory).getInt32(ret + 4, true)];
  }

  async rbFuncallvProtectAsync(recv: RbAbiValue, mid: RbAbi.RbId, args: RbAbiValue[]): Promise<[RbAbiValue, number]> {
    const self = this as unknown as _RbAbiGuestPrivate;
    const memory = self._exports.memory;
    const realloc = self._exports["cabi_realloc"] as (...args: any[]) => number;
    const wasm = WebAssembly as unknown as _WebAssemblyPrivate;

    const obj0 = recv;
    if (!(obj0 instanceof RbAbi.RbAbiValue)) throw new TypeError('expected instance of RbAbiValue');
    const vec2 = args;
    const len2 = vec2.length;
    const result2 = realloc(0, 0, 4, len2 * 4);
    for (let i = 0; i < vec2.length; i++) {
      const e = vec2[i];
      const base = result2 + i * 4;
      const obj1 = e;
      if (!(obj1 instanceof RbAbi.RbAbiValue)) throw new TypeError('expected instance of RbAbiValue');
      data_view(memory).setInt32(base + 0, self._resource0_slab.insert(obj1.clone()), true);
    }
    const ret = await wasm.promising(self._exports['rb-funcallv-protect: func(recv: handle<rb-abi-value>, mid: u32, args: list<handle<rb-abi-value>>) -> tuple<handle<rb-abi-value>, s32>'] as (...args: any[]) => any)(
      self._resource0_slab.insert(obj0.clone()), to_uint32(mid), result2, len2
    );
    return [self._resource0_slab.remove(data_view(memory).getInt32(ret + 0, true)), data_view(memory).getInt32(ret + 4, true)];
  }
}

export class ComponentBinding implements Binding {
  underlying: typeof RubyJsRubyRuntime;

  constructor() {}

  setUnderlying(underlying: typeof RubyJsRubyRuntime): void {
    this.underlying = underlying;
  }

  rubyShowVersion(): void {
    this.underlying.rubyShowVersion();
  }
  rubyInit(args: string[]): void {
    this.underlying.rubyInit(args);
  }
  rubyInitLoadpath(): void {
    this.underlying.rubyInitLoadpath();
  }
  rbEvalStringProtect(str: string): [RbAbiValue, number] {
    return this.underlying.rbEvalStringProtect(str);
  }
  rbFuncallvProtect(recv: RbAbiValue, mid: number, args: RbAbiValue[]): [RbAbiValue, number] {
    return this.underlying.rbFuncallvProtect(recv, mid, args);
  }
  rbIntern(name: string): number {
    return this.underlying.rbIntern(name);
  }
  rbErrinfo(): RbAbiValue {
    return this.underlying.rbErrinfo();
  }
  rbClearErrinfo(): void {
    return this.underlying.rbClearErrinfo();
  }
  rstringPtr(value: RbAbiValue): string {
    return this.underlying.rstringPtr(value);
  }
  rbVmBugreport(): void {
    this.underlying.rbVmBugreport();
  }
  rbGcEnable(): boolean {
    return this.underlying.rbGcEnable();
  }
  rbGcDisable(): boolean {
    return this.underlying.rbGcDisable();
  }
  rbSetShouldProhibitRewind(newValue: boolean): boolean {
    return this.underlying.rbSetShouldProhibitRewind(newValue);
  }

  async rbEvalStringProtectAsync(code: string): Promise<[RbAbiValue, number]> {
    throw new Error("rbEvalStringProtectAsync is not supported in the component binding");
  }
  async rbFuncallvProtectAsync(recv: RbAbiValue, mid: number, args: RbAbiValue[]): Promise<[RbAbiValue, number]> {
    throw new Error("rbFuncallvProtectAsync is not supported in the component binding");
  }

  async setInstance(instance: WebAssembly.Instance): Promise<void> {
    // No-op
  }
  addToImports(imports: WebAssembly.Imports): void {
    // No-op
  }
}
