import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { documentoService } from "@/server/services/documento.service";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const filtros = {
    proveedorId: searchParams.get("proveedorId") ? Number(searchParams.get("proveedorId")) : undefined,
    conceptoId: searchParams.get("conceptoId") ? Number(searchParams.get("conceptoId")) : undefined,
    estado: (searchParams.get("estado") as any) || undefined,
    fechaDesde: searchParams.get("fechaDesde") ? new Date(searchParams.get("fechaDesde")!) : undefined,
    fechaHasta: searchParams.get("fechaHasta") ? new Date(searchParams.get("fechaHasta")!) : undefined,
  };

  const documentos = await documentoService.listar(filtros);
  return NextResponse.json({ data: documentos });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  try {
    const body = await req.json();
    const documento = await documentoService.crear(body);
    return NextResponse.json({ data: documento }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
