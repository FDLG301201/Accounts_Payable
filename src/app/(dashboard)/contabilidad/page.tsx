import { auth } from "@/lib/auth";
import { Topbar } from "@/components/layout/topbar";
import { AsientosView } from "@/components/contabilidad/asientos-view";

export default async function ContabilidadPage() {
  const session = await auth();

  return (
    <div className="flex flex-col">
      <Topbar title="Asientos Contables" userName={session?.user.name ?? ""} userRole={session?.user.role} />
      <main className="flex-1 p-6">
        <div className="mb-6">
          <p className="text-slate-600 text-sm">
            Asientos registrados en el sistema de contabilidad central por este auxiliar de Cuentas por Pagar
            (<span className="font-mono text-xs">auxiliarId = 4</span>). Cada registro y cada pago de documento
            genera automáticamente su asiento de partida doble.
          </p>
        </div>
        <AsientosView />
      </main>
    </div>
  );
}
