import { auth } from "@/lib/auth";
import { proveedorService } from "@/server/services/proveedor.service";
import { Topbar } from "@/components/layout/topbar";
import { ProveedoresTable } from "@/components/proveedores/proveedores-table";

export default async function ProveedoresPage() {
  const session = await auth();
  const proveedores = await proveedorService.listar(true);

  return (
    <div className="flex flex-col">
      <Topbar title="Gestión de Proveedores" userName={session?.user.name ?? ""} userRole={session?.user.role} />
      <main className="flex-1 p-6">
        <div className="mb-6">
          <p className="text-slate-600 text-sm">
            Gestione los proveedores y consulte el balance pendiente de cada uno.
          </p>
        </div>
        <ProveedoresTable initialData={JSON.parse(JSON.stringify(proveedores))} />
      </main>
    </div>
  );
}
