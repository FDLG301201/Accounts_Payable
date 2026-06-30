"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Pencil, ToggleLeft, ToggleRight, Plus, Search, Building, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ProveedorForm } from "./proveedor-form";
import { ProveedorInput } from "@/types/schemas";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Proveedor {
  id: number;
  nombre: string;
  tipoPersona: string;
  documento: string;
  balance: number | string;
  estado: string;
  creadoEn: string | Date;
  _count?: { documentosPagar: number };
}

export function ProveedoresTable({ initialData }: { initialData: Proveedor[] }) {
  const [data, setData] = useState(initialData);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<Proveedor | null>(null);

  const filtered = data.filter((p) =>
    p.nombre.toLowerCase().includes(search.toLowerCase()) ||
    p.documento.includes(search)
  );

  const handleSubmit = async (input: ProveedorInput) => {
    if (editItem) {
      const res = await fetch(`/api/proveedores/${editItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error); return; }
      setData((prev) => prev.map((p) => (p.id === editItem.id ? { ...p, ...json.data } : p)));
      toast.success("Proveedor actualizado correctamente");
    } else {
      const res = await fetch("/api/proveedores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error); return; }
      setData((prev) => [...prev, json.data]);
      toast.success("Proveedor creado correctamente");
    }
    setDialogOpen(false);
    setEditItem(null);
  };

  const toggleEstado = async (proveedor: Proveedor) => {
    const nuevoEstado = proveedor.estado === "ACTIVO" ? "INACTIVO" : "ACTIVO";
    const res = await fetch(`/api/proveedores/${proveedor.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: nuevoEstado }),
    });
    const json = await res.json();
    if (!res.ok) { toast.error(json.error); return; }
    setData((prev) => prev.map((p) => (p.id === proveedor.id ? { ...p, estado: nuevoEstado } : p)));
    toast.success(`Proveedor ${nuevoEstado === "ACTIVO" ? "activado" : "inactivado"}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input placeholder="Buscar por nombre o documento..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Button onClick={() => { setEditItem(null); setDialogOpen(true); }}>
          <Plus className="h-4 w-4" /> Nuevo Proveedor
        </Button>
      </div>

      <div className="rounded-lg border bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>Proveedor</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Documento</TableHead>
              <TableHead>Balance</TableHead>
              <TableHead>Docs.</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-slate-400">
                  No hay proveedores registrados aún.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium text-slate-800">{p.nombre}</p>
                      <p className="text-xs text-slate-400">#{p.id}</p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      {p.tipoPersona === "JURIDICA" ? (
                        <Building className="h-3.5 w-3.5 text-indigo-500" />
                      ) : (
                        <User className="h-3.5 w-3.5 text-slate-500" />
                      )}
                      <span className="text-xs text-slate-600">
                        {p.tipoPersona === "JURIDICA" ? "Jurídica" : "Física"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm">{p.documento}</TableCell>
                  <TableCell>
                    <span className={`font-semibold ${Number(p.balance) > 0 ? "text-amber-600" : "text-slate-500"}`}>
                      {formatCurrency(p.balance)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{p._count?.documentosPagar ?? 0}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={p.estado === "ACTIVO" ? "success" : "inactive"}>
                      {p.estado === "ACTIVO" ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="icon" onClick={() => { setEditItem(p); setDialogOpen(true); }} title="Editar">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleEstado(p)}
                        title={p.estado === "ACTIVO" ? "Inactivar" : "Activar"}
                        className={p.estado === "ACTIVO" ? "hover:text-amber-600" : "hover:text-emerald-600"}
                      >
                        {p.estado === "ACTIVO" ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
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
            <DialogTitle>{editItem ? "Editar Proveedor" : "Nuevo Proveedor"}</DialogTitle>
          </DialogHeader>
          <ProveedorForm
            defaultValues={editItem ? { nombre: editItem.nombre, tipoPersona: editItem.tipoPersona as "FISICA" | "JURIDICA", documento: editItem.documento, id: editItem.id } : undefined}
            onSubmit={handleSubmit}
            onCancel={() => { setDialogOpen(false); setEditItem(null); }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
