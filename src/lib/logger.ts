/**
 * Pencatatan error server terstruktur.
 *
 * Selalu menulis JSON satu baris ke stderr (tertangkap log Vercel), dan
 * bila ERROR_WEBHOOK_URL diisi, meneruskan ringkasannya ke webhook
 * (mis. Discord/Slack/Telegram bridge) dengan timeout pendek agar tidak
 * memperlambat respons ke user.
 */

export type LogContext = Record<string, unknown>;

function serializeError(error: unknown): { name: string; message: string; stack?: string } {
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack };
  }
  return { name: "UnknownError", message: String(error) };
}

export async function logError(
  scope: string,
  error: unknown,
  context: LogContext = {},
): Promise<void> {
  const entry = {
    level: "error",
    scope,
    time: new Date().toISOString(),
    error: serializeError(error),
    ...context,
  };
  console.error(JSON.stringify(entry));

  const webhook = process.env.ERROR_WEBHOOK_URL;
  if (!webhook) return;
  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: `[ResepKan] ${scope}: ${entry.error.message}`,
        ...entry,
        error: { name: entry.error.name, message: entry.error.message },
      }),
      signal: AbortSignal.timeout(2000),
    });
  } catch {
    // Webhook gagal tidak boleh mengganggu request utama.
  }
}
