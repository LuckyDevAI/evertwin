// MIT: @diffusionstudio/vits-web 1.0.3, bundled Piper phonemizer.
export interface PiperModule {
  callMain(args: string[]): void;
}
export function createPiperPhonemize(options: {
  wasmBinary: ArrayBuffer;
  getPreloadedPackage: () => ArrayBuffer;
  print: (value: string) => void;
  printErr: (value: string) => void;
  locateFile: (name: string) => string;
}): Promise<PiperModule>;