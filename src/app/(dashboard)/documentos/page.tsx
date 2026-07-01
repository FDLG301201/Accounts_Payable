import { auth } from "@/lib/auth";
import { documentoService } from "@/server/services/documento.service";
import { proveedorService } from "@/server/services/proveedor.service";
import { conceptoService } from "@/server/services/concepto.service";
import { Topbar } from "@/components/layout/topbar";
import { DocumentosTable } from "@/components/documentos/documentos-table";

export default async function DocumentosPage() {
  const session = await auth();
  const [documentos, proveedores, conceptos] = await Promise.all([
    documentoService.listar(),
    proveedorService.listar(false),
    conceptoService.listar(false),
  ]);

  return (
    <div className="flex flex-col">
      <Topbar title="Documentos por Pagar" userName={session?.user.name ?? ""} userRole={session?.user.role} />
      <main className="flex-1 p-6">
        <div className="mb-6">
          <p className="text-slate-600 text-sm">
            Registre y gestione las facturas por pagar. Marque documentos como pagados para actualizar el balance del proveedor.
          </p>
        </div>
        <DocumentosTable
          initialData={JSON.parse(JSON.stringify(documentos))}
          proveedores={JSON.parse(JSON.stringify(proveedores))}
          conceptos={JSON.parse(JSON.stringify(conceptos))}
          userRole={session?.user.role ?? "OPERADOR"}
        />
      </main>
    </div>
  );
}
