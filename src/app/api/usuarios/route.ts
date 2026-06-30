import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { usuarioService } from "@/server/services/usuario.service";

function requireAdmin(session: any) {
  if (!session || session.user?.role !== "ADMINISTRADOR") {
    return NextResponse.json({ error: "Acceso restringido a administradores" }, { status: 403 });
  }
  return null;
}

export async function GET() {
  const session = await auth();
  const denied = requireAdmin(session);
  if (denied) return denied;

  const usuarios = await usuarioService.listar();
  return NextResponse.json({ data: usuarios });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  const denied = requireAdmin(session);
  if (denied) return denied;

  try {
    const body = await req.json();
    const usuario = await usuarioService.crear(body);
    return NextResponse.json({ data: usuario }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
