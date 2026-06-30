import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { conceptoService } from "@/server/services/concepto.service";

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  try {
    const concepto = await conceptoService.obtener(Number(params.id));
    return NextResponse.json({ data: concepto });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 404 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  try {
    const body = await req.json();
    const concepto = await conceptoService.actualizar(Number(params.id), body);
    return NextResponse.json({ data: concepto });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  try {
    const { estado } = await req.json();
    const concepto = await conceptoService.cambiarEstado(Number(params.id), estado);
    return NextResponse.json({ data: concepto });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
