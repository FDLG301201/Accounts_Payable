import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listarAsientos, AUXILIAR_CXP } from "@/lib/contabilidad";

/**
 * Consulta los asientos contables generados por este auxiliar (CxP).
 * El filtrado ocurre en el WS central vía ?auxiliarId=4.
 */
export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  try {
    const asientos = await listarAsientos();

    return NextResponse.json({
      data: asientos,
      resumen: {
        cantidad: asientos.length,
        totalDebitado: asientos.reduce((s, a) => s + a.monto, 0),
        descuadrados: asientos.filter((a) => !a.cuadrado).length,
        auxiliarId: AUXILIAR_CXP,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 });
  }
}
