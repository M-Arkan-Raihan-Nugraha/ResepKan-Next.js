import { readJson } from "@/lib/api";
import { logError } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";
import { getViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Menerima laporan error dari error boundary client.
 * Isi dibatasi panjangnya dan di-rate-limit per perangkat.
 */
export async function POST(request: Request): Promise<Response> {
  const viewer = await getViewer();
  const rl = rateLimit(`client-error:${viewer.id}`, { limit: 10, windowMs: 60_000 });
  if (!rl.allowed) return new Response(null, { status: 429 });

  const body = await readJson<{ message?: unknown; digest?: unknown; path?: unknown }>(request);
  const message =
    typeof body?.message === "string" ? body.message.slice(0, 500) : "Unknown client error";
  await logError("client", new Error(message), {
    digest: typeof body?.digest === "string" ? body.digest.slice(0, 100) : undefined,
    path: typeof body?.path === "string" ? body.path.slice(0, 200) : undefined,
  });
  return new Response(null, { status: 204 });
}
