import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { proveedorService } from "@/server/services/proveedor.service";

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  try {
    const proveedor = await proveedorService.obtener(Number(params.id));
    return NextResponse.json({ data: proveedor });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 404 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  try {
    const body = await req.json();
    const proveedor = await proveedorService.actualizar(Number(params.id), body);
    return NextResponse.json({ data: proveedor });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  try {
    const { estado } = await req.json();
    const proveedor = await proveedorService.cambiarEstado(Number(params.id), estado);
    return NextResponse.json({ data: proveedor });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
