export class NativeModule {}
export class CodedError extends Error {}
export function registerWebModule(Module: new () => object): object {
  return new Module();
}
