"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Pencil, ToggleLeft, ToggleRight, Plus, Shield, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { UsuarioForm } from "./usuario-form";
import { UsuarioInput } from "@/types/schemas";
import { formatDate } from "@/lib/utils";

interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: string;
  estado: string;
  creadoEn: string | Date;
}

export function UsuariosTable({ initialData }: { initialData: Usuario[] }) {
  const [data, setData] = useState(initialData);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<Usuario | null>(null);

  const handleSubmit = async (input: UsuarioInput) => {
    if (editItem) {
      const res = await fetch(`/api/usuarios/${editItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error); return; }
      setData((prev) => prev.map((u) => (u.id === editItem.id ? { ...u, ...json.data } : u)));
      toast.success("Usuario actualizado correctamente");
    } else {
      const res = await fetch("/api/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error); return; }
      setData((prev) => [...prev, json.data]);
      toast.success("Usuario creado correctamente");
    }
    setDialogOpen(false);
    setEditItem(null);
  };

  const toggleEstado = async (usuario: Usuario) => {
    const nuevoEstado = usuario.estado === "ACTIVO" ? "INACTIVO" : "ACTIVO";
    const res = await fetch(`/api/usuarios/${usuario.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: nuevoEstado }),
    });
    const json = await res.json();
    if (!res.ok) { toast.error(json.error); return; }
    setData((prev) => prev.map((u) => (u.id === usuario.id ? { ...u, estado: nuevoEstado } : u)));
    toast.success(`Usuario ${nuevoEstado === "ACTIVO" ? "activado" : "inactivado"}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => { setEditItem(null); setDialogOpen(true); }}>
          <Plus className="h-4 w-4" /> Nuevo Usuario
        </Button>
      </div>

      <div className="rounded-lg border bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Usuario</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Creado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-slate-400">
                  No hay usuarios registrados.
                </TableCell>
              </TableRow>
            ) : (
              data.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center">
                        <span className="text-xs font-bold text-indigo-700">{u.nombre.charAt(0)}</span>
                      </div>
                      <span className="font-medium text-slate-800">{u.nombre}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-600">{u.email}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      {u.rol === "ADMINISTRADOR" ? (
                        <Shield className="h-3.5 w-3.5 text-indigo-600" />
                      ) : (
                        <User className="h-3.5 w-3.5 text-slate-500" />
                      )}
                      <Badge variant={u.rol === "ADMINISTRADOR" ? "default" : "secondary"} className="text-xs">
                        {u.rol === "ADMINISTRADOR" ? "Administrador" : "Operador"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.estado === "ACTIVO" ? "success" : "inactive"}>
                      {u.estado === "ACTIVO" ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-slate-500 text-sm">{formatDate(u.creadoEn)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => { setEditItem(u); setDialogOpen(true); }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleEstado(u)}
                        className={u.estado === "ACTIVO" ? "hover:text-amber-600" : "hover:text-emerald-600"}
                      >
                        {u.estado === "ACTIVO" ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditItem(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editItem ? "Editar Usuario" : "Nuevo Usuario"}</DialogTitle>
          </DialogHeader>
          <UsuarioForm
            defaultValues={editItem ? { nombre: editItem.nombre, email: editItem.email, rol: editItem.rol as any, estado: editItem.estado as any, id: editItem.id } : undefined}
            onSubmit={handleSubmit}
            onCancel={() => { setDialogOpen(false); setEditItem(null); }}
            isEdit={!!editItem}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
