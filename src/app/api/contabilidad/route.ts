import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { listarCuentas, listarAuxiliares, AUXILIAR_CXP, CUENTAS } from "@/lib/contabilidad";

/**
 * Diagnóstico de la integración contable: verifica que el WS central responda
 * y devuelve los catálogos junto con la configuración que usa este auxiliar.
 */
export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  try {
    const [cuentas, auxiliares] = await Promise.all([listarCuentas(), listarAuxiliares()]);

    return NextResponse.json({
      data: {
        conectado: true,
        configuracion: {
          auxiliarId: AUXILIAR_CXP,
          auxiliar: auxiliares.find((a) => a.id === AUXILIAR_CXP)?.nombre ?? "desconocido",
          cuentaCaja: cuentas.find((c) => c.id === CUENTAS.CAJA_GENERAL) ?? null,
          cuentaPorPagar: cuentas.find((c) => c.id === CUENTAS.CUENTAS_POR_PAGAR) ?? null,
        },
        asientos: {
          registro: "DÉBITO 101 Caja General → CRÉDITO 201 Cuentas por Pagar",
          pago: "DÉBITO 201 Cuentas por Pagar → CRÉDITO 101 Caja General",
          reversion: "DÉBITO 101 Caja General → CRÉDITO 201 Cuentas por Pagar",
        },
        cuentas,
        auxiliares,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ data: { conectado: false }, error: e.message }, { status: 502 });
  }
}
