import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { cleanupExpired } from "@/features/storage/cleanup";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  const designId = String(form.get("designId") ?? "");

  if (
    !(file instanceof File) ||
    file.type !== "image/png" ||
    file.size > 4_000_000
  ) {
    return NextResponse.json({ error: "invalid file" }, { status: 400 });
  }

  const id = crypto.randomUUID();
  const path = `${id}.png`;
  const buf = Buffer.from(await file.arrayBuffer());

  const up = await supabaseAdmin.storage
    .from("strips")
    .upload(path, buf, { contentType: "image/png" });
  if (up.error)
    return NextResponse.json({ error: "upload failed" }, { status: 500 });

  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const ins = await supabaseAdmin
    .from("sessions")
    .insert({ id, design_id: designId, file_path: path, expires_at: expires });
  if (ins.error) {
    await supabaseAdmin.storage.from("strips").remove([path]);
    return NextResponse.json({ error: "db failed" }, { status: 500 });
  }

  // limpieza oportunista: cada guardado borra lo vencido
  cleanupExpired().catch(() => {});
  return NextResponse.json({ id });
}
