// Server log for failures. Only the error's name and message, so no buyer data ends up in logs.
export function logError(context: string, error?: unknown): void {
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : "";
  console.error(`[key4chain] ${context} ${detail}`.trim());
}
