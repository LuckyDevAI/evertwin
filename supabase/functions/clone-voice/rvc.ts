// RVC (Retrieval-based Voice Conversion) placeholder
// 
// RVC requires Python/PyTorch with CUDA GPU and cannot run in Deno/Edge Functions.
// Voice cloning is handled by ElevenLabs API in the main index.ts.
//
// If a local RVC solution becomes available for Deno/WASM in the future,
// this file will contain the integration logic.

export const RVC_NOT_AVAILABLE = true;
export const RVC_REASON = "RVC requires Python/PyTorch runtime with CUDA GPU. Not compatible with Deno Edge Functions.";
