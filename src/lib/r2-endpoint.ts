export function r2Endpoint(accountId: string, override?: string): string {
  // A bucket in a jurisdiction such as the EU has its own endpoint, given through R2_URL.
  return override ? new URL(override).origin : `https://${accountId}.r2.cloudflarestorage.com`;
}
