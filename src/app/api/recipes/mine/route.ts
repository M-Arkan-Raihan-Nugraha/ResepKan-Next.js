import { listUserRecipes } from "@/lib/data/store";
import { getViewer } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const viewer = await getViewer();
  if (!viewer.isAuthenticated) {
    return Response.json(
      { error: { code: "UNAUTHORIZED", message: "Masuk dulu untuk melihat koleksi." } },
      { status: 401 },
    );
  }
  const data = await listUserRecipes(viewer.id);
  return Response.json({ data });
}
