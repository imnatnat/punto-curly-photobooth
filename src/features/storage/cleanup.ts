import { supabaseAdmin } from "@/lib/supabaseAdmin";

// Borra del storage las fotos vencidas y marca la sesión como eliminada
export async function cleanupExpired(): Promise<number> {
  const { data } = await supabaseAdmin
    .from("sessions")
    .select("id,file_path")
    .lt("expires_at", new Date().toISOString())
    .is("deleted_at", null)
    .limit(200);
  if (!data || !data.length) return 0;
  await supabaseAdmin.storage
    .from("strips")
    .remove(data.map((r) => r.file_path));
  await supabaseAdmin
    .from("sessions")
    .update({ deleted_at: new Date().toISOString() })
    .in(
      "id",
      data.map((r) => r.id),
    );
  return data.length;
}
