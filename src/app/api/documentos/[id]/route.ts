import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { documentoService } from "@/server/services/documento.service";

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  try {
    const doc = await documentoService.obtener(Number(params.id));
    return NextResponse.json({ data: doc });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 404 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  try {
    const body = await req.json().catch(() => ({}));
    const accion = body?.accion ?? "PAGAR";

    if (accion === "REVERTIR") {
      if (session.user.role !== "ADMINISTRADOR") {
        return NextResponse.json({ error: "Solo los administradores pueden revertir el estado de un documento" }, { status: 403 });
      }
      const doc = await documentoService.revertirAPendiente(Number(params.id));
      return NextResponse.json({ data: doc });
    }

    const doc = await documentoService.marcarPagado(Number(params.id));
    return NextResponse.json({ data: doc });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
