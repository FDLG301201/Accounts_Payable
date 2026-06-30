import { auth } from "@/lib/auth";
import { conceptoService } from "@/server/services/concepto.service";
import { Topbar } from "@/components/layout/topbar";
import { ConceptosTable } from "@/components/conceptos/conceptos-table";

export default async function ConceptosPage() {
  const session = await auth();
  const conceptos = await conceptoService.listar(true);

  return (
    <div className="flex flex-col">
      <Topbar title="Gestión de Conceptos" userName={session?.user.name ?? ""} userRole={session?.user.role} />
      <main className="flex-1 p-6">
        <div className="mb-6">
          <p className="text-slate-600 text-sm">
            Administre los conceptos de pago que clasifican los documentos por pagar.
          </p>
        </div>
        <ConceptosTable initialData={JSON.parse(JSON.stringify(conceptos))} />
      </main>
    </div>
  );
}
