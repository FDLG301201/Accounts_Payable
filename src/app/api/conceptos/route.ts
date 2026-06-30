import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { conceptoService } from "@/server/services/concepto.service";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "true";
  const conceptos = await conceptoService.listar(all);
  return NextResponse.json({ data: conceptos });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  try {
    const body = await req.json();
    const concepto = await conceptoService.crear(body);
    return NextResponse.json({ data: concepto }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
