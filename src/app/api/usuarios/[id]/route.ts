import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { usuarioService } from "@/server/services/usuario.service";

function requireAdmin(session: any) {
  if (!session || session.user?.role !== "ADMINISTRADOR") {
    return NextResponse.json({ error: "Acceso restringido a administradores" }, { status: 403 });
  }
  return null;
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  const denied = requireAdmin(session);
  if (denied) return denied;
  try {
    const body = await req.json();
    const usuario = await usuarioService.actualizar(Number(params.id), body);
    return NextResponse.json({ data: usuario });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  const denied = requireAdmin(session);
  if (denied) return denied;
  try {
    const { estado } = await req.json();
    const usuario = await usuarioService.cambiarEstado(Number(params.id), estado);
    return NextResponse.json({ data: usuario });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
