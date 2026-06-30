import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { usuarioService } from "@/server/services/usuario.service";
import { Topbar } from "@/components/layout/topbar";
import { UsuariosTable } from "@/components/usuarios/usuarios-table";

export default async function UsuariosPage() {
  const session = await auth();
  if (session?.user.role !== "ADMINISTRADOR") redirect("/dashboard");

  const usuarios = await usuarioService.listar();

  return (
    <div className="flex flex-col">
      <Topbar title="Gestión de Usuarios" userName={session?.user.name ?? ""} userRole={session?.user.role} />
      <main className="flex-1 p-6">
        <div className="mb-6">
          <p className="text-slate-600 text-sm">
            Administre los usuarios del sistema. Solo los administradores pueden acceder a este módulo.
          </p>
        </div>
        <UsuariosTable initialData={JSON.parse(JSON.stringify(usuarios))} />
      </main>
    </div>
  );
}
