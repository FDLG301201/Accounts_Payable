import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { proveedorService } from "@/server/services/proveedor.service";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "true";
  const proveedores = await proveedorService.listar(all);
  return NextResponse.json({ data: proveedores });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  try {
    const body = await req.json();
    const proveedor = await proveedorService.crear(body);
    return NextResponse.json({ data: proveedor }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
