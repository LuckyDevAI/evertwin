// Terminal denials must never trigger automated retries or a provider fallback.
export function pauseTelfyCatalog(status: number, invalidOutput = false): boolean {
  return (status >= 400 && status < 500 && status !== 429) || invalidOutput;
}