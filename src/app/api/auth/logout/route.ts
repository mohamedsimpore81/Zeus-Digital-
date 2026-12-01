import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { csrfError, sameOrigin, serverError } from "@/lib/security";
export async function POST(req: Request) { if (!sameOrigin(req)) return csrfError(); try { await destroySession(); return NextResponse.json({ ok: true }); } catch (e) { return serverError(e); } }
