import { auth } from "@/lib/auth";
import { proveedorService } from "@/server/services/proveedor.service";
import { conceptoService } from "@/server/services/concepto.service";
import { Topbar } from "@/components/layout/topbar";
import { ReporteView } from "@/components/reportes/reporte-view";

export default async function ReportesPage() {
  const session = await auth();
  const [proveedores, conceptos] = await Promise.all([
    proveedorService.listar(true),
    conceptoService.listar(true),
  ]);

  return (
    <div className="flex flex-col">
      <Topbar title="Consultas y Reportes" userName={session?.user.name ?? ""} userRole={session?.user.role} />
      <main className="flex-1 p-6">
        <div className="mb-6">
          <p className="text-slate-600 text-sm">
            Consulte documentos por proveedor, fecha, estado y concepto. Exporte los resultados a Excel.
          </p>
        </div>
        <ReporteView
          proveedores={JSON.parse(JSON.stringify(proveedores))}
          conceptos={JSON.parse(JSON.stringify(conceptos))}
        />
      </main>
    </div>
  );
}
