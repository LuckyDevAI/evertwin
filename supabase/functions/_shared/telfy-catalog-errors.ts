// Terminal denials must never trigger automated retries or a provider fallback.
export function pauseTelfyCatalog(status: number, invalidOutput = false): boolean {
  return [400, 401, 402, 403, 404, 429].includes(status) || invalidOutput;
}