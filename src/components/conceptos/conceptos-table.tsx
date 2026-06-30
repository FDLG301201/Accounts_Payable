"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Pencil, ToggleLeft, ToggleRight, Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConceptoForm } from "./concepto-form";
import { ConceptoInput } from "@/types/schemas";
import { formatDate } from "@/lib/utils";

interface Concepto {
  id: number;
  descripcion: string;
  estado: string;
  creadoEn: string | Date;
  _count?: { documentos: number };
}

interface ConceptosTableProps {
  initialData: Concepto[];
}

export function ConceptosTable({ initialData }: ConceptosTableProps) {
  const [data, setData] = useState(initialData);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<Concepto | null>(null);

  const filtered = data.filter((c) =>
    c.descripcion.toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (input: ConceptoInput) => {
    if (editItem) {
      const res = await fetch(`/api/conceptos/${editItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error); return; }
      setData((prev) => prev.map((c) => (c.id === editItem.id ? { ...c, ...json.data } : c)));
      toast.success("Concepto actualizado correctamente");
    } else {
      const res = await fetch("/api/conceptos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      if (!res.ok) { toast.error(json.error); return; }
      setData((prev) => [...prev, json.data]);
      toast.success("Concepto creado correctamente");
    }
    setDialogOpen(false);
    setEditItem(null);
  };

  const toggleEstado = async (concepto: Concepto) => {
    const nuevoEstado = concepto.estado === "ACTIVO" ? "INACTIVO" : "ACTIVO";
    const res = await fetch(`/api/conceptos/${concepto.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: nuevoEstado }),
    });
    const json = await res.json();
    if (!res.ok) { toast.error(json.error); return; }
    setData((prev) => prev.map((c) => (c.id === concepto.id ? { ...c, estado: nuevoEstado } : c)));
    toast.success(`Concepto ${nuevoEstado === "ACTIVO" ? "activado" : "inactivado"}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar concepto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={() => { setEditItem(null); setDialogOpen(true); }}>
          <Plus className="h-4 w-4" /> Nuevo Concepto
        </Button>
      </div>

      <div className="rounded-lg border bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>ID</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Documentos</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Creado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-slate-400">
                  No hay conceptos registrados aún.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="text-slate-500 text-xs">#{c.id}</TableCell>
                  <TableCell className="font-medium text-slate-800">{c.descripcion}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{c._count?.documentos ?? 0}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={c.estado === "ACTIVO" ? "success" : "inactive"}>
                      {c.estado === "ACTIVO" ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-slate-500 text-sm">{formatDate(c.creadoEn)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => { setEditItem(c); setDialogOpen(true); }}
                        title="Editar"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleEstado(c)}
                        title={c.estado === "ACTIVO" ? "Inactivar" : "Activar"}
                        className={c.estado === "ACTIVO" ? "hover:text-amber-600" : "hover:text-emerald-600"}
                      >
                        {c.estado === "ACTIVO" ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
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
            <DialogTitle>{editItem ? "Editar Concepto" : "Nuevo Concepto"}</DialogTitle>
          </DialogHeader>
          <ConceptoForm
            defaultValues={editItem ? { ...editItem, estado: editItem.estado as "ACTIVO" | "INACTIVO" } : undefined}
            onSubmit={handleSubmit}
            onCancel={() => { setDialogOpen(false); setEditItem(null); }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
