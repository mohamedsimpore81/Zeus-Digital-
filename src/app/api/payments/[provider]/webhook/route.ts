import { NextResponse } from "next/server";
// Aucun prestataire n'est configuré. Ne jamais traiter un webhook non vérifié.
export async function POST() { return NextResponse.json({ error: "Prestataire de paiement non configuré." }, { status: 503 }); }
