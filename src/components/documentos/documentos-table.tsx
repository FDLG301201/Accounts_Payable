"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Search, CheckCircle, Filter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DocumentoForm } from "./documento-form";
import { DocumentoInput } from "@/types/schemas";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Proveedor { id: number; nombre: string; tipoPersona: string; }
interface Concepto { id: number; descripcion: string; }

interface Documento {
  id: number;
  numeroDocumento: string;
  numeroFactura: string;
  fechaDocumento: string | Date;
  monto: number | string;
  estado: string;
  proveedor?: Proveedor;
  concepto?: Concepto;
}

interface DocumentosTableProps {
  initialData: Documento[];
  proveedores: Proveedor[];
  conceptos: Concepto[];
}

export function DocumentosTable({ initialData, proveedores, conceptos }: DocumentosTableProps) {
  const [data, setData] = useState(initialData);
  const [search, setSearch] = useState("");
  const [filterEstado, setFilterEstado] = useState<string>("TODOS");
  const [dialogOpen, setDialogOpen] = useState(false);

  const filtered = data.filter((d) => {
    const matchSearch =
      d.numeroDocumento.toLowerCase().includes(search.toLowerCase()) ||
      d.numeroFactura.toLowerCase().includes(search.toLowerCase()) ||
      d.proveedor?.nombre.toLowerCase().includes(search.toLowerCase());
    const matchEstado = filterEstado === "TODOS" || d.estado === filterEstado;
    return matchSearch && matchEstado;
  });

  const handleSubmit = async (input: DocumentoInput) => {
    const res = await fetch("/api/documentos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const json = await res.json();
    if (!res.ok) { toast.error(json.error); return; }
    setData((prev) => [json.data, ...prev]);
    toast.success("Documento registrado correctamente");
    setDialogOpen(false);
  };

  const marcarPagado = async (id: number) => {
    const res = await fetch(`/api/documentos/${id}`, { method: "PATCH" });
    const json = await res.json();
    if (!res.ok) { toast.error(json.error); return; }
    setData((prev) => prev.map((d) => (d.id === id ? { ...d, estado: "PAGADO" } : d)));
    toast.success("Documento marcado como pagado. Balance del proveedor actualizado.");
  };

  const totalFiltrado = filtered.reduce((acc, d) => acc + Number(d.monto), 0);
  const totalPendiente = filtered.filter(d => d.estado === "PENDIENTE").reduce((acc, d) => acc + Number(d.monto), 0);

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-3 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input placeholder="Buscar documento, factura, proveedor..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 w-72" />
          </div>
          <Select value={filterEstado} onValueChange={setFilterEstado}>
            <SelectTrigger className="w-40">
              <Filter className="h-4 w-4 mr-1" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODOS">Todos</SelectItem>
              <SelectItem value="PENDIENTE">Pendiente</SelectItem>
              <SelectItem value="PAGADO">Pagado</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4" /> Nuevo Documento
        </Button>
      </div>

      {/* Totales */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Total filtrado", value: totalFiltrado, color: "text-slate-700" },
          { label: "Pendiente", value: totalPendiente, color: "text-amber-600" },
          { label: "Pagado", value: totalFiltrado - totalPendiente, color: "text-emerald-600" },
        ].map((t) => (
          <div key={t.label} className="rounded-lg border bg-white px-4 py-3">
            <p className="text-xs text-slate-500">{t.label}</p>
            <p className={`text-lg font-bold ${t.color}`}>{formatCurrency(t.value)}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead>N° Documento</TableHead>
              <TableHead>N° Factura</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Concepto</TableHead>
              <TableHead>Monto</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-slate-400">
                  No hay documentos que coincidan con los filtros.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-mono text-sm font-medium">{d.numeroDocumento}</TableCell>
                  <TableCell className="font-mono text-sm text-slate-600">{d.numeroFactura}</TableCell>
                  <TableCell className="text-sm text-slate-600">{formatDate(d.fechaDocumento)}</TableCell>
                  <TableCell className="max-w-[160px] truncate text-sm">{d.proveedor?.nombre}</TableCell>
                  <TableCell className="text-sm text-slate-600">{d.concepto?.descripcion}</TableCell>
                  <TableCell className="font-semibold">{formatCurrency(d.monto)}</TableCell>
                  <TableCell>
                    <Badge variant={d.estado === "PENDIENTE" ? "warning" : "success"}>
                      {d.estado === "PENDIENTE" ? "Pendiente" : "Pagado"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      {d.estado === "PENDIENTE" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => marcarPagado(d.id)}
                          className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 gap-1.5"
                        >
                          <CheckCircle className="h-4 w-4" />
                          Pagar
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Registrar Documento por Pagar</DialogTitle>
          </DialogHeader>
          <DocumentoForm
            proveedores={proveedores}
            conceptos={conceptos}
            onSubmit={handleSubmit}
            onCancel={() => setDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
