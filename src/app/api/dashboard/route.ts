import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { documentoService } from "@/server/services/documento.service";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const kpis = await documentoService.kpis();
  return NextResponse.json({ data: kpis });
}
