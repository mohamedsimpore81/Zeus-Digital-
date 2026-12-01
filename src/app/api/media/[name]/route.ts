import { NextResponse } from "next/server";
import { isMediaName, readStored } from "@/lib/storage";
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!isMediaName(name)) return new NextResponse(null, { status: 404 });
  try { const data = await readStored(`media/${name}`); return new NextResponse(new Uint8Array(data), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } }); } catch { return new NextResponse(null, { status: 404 }); }
}
