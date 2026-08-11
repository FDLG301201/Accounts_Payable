"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Search, CheckCircle, Filter, RotateCcw, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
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
  asientoRegistroId?: number | null;
  asientoPagoId?: number | null;
}

type AccionConfirmacion = "PAGAR" | "REVERTIR";

interface ConfirmState {
  open: boolean;
  accion: AccionConfirmacion;
  documento: Documento | null;
}

interface DocumentosTableProps {
  initialData: Documento[];
  proveedores: Proveedor[];
  conceptos: Concepto[];
  userRole: string;
}

export function DocumentosTable({ initialData, proveedores, conceptos, userRole }: DocumentosTableProps) {
  const esAdmin = userRole === "ADMINISTRADOR";
  const [data, setData] = useState(initialData);
  const [search, setSearch] = useState("");
  const [filterEstado, setFilterEstado] = useState<string>("TODOS");
  const [nuevoDialogOpen, setNuevoDialogOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState>({
    open: false,
    accion: "PAGAR",
    documento: null,
  });
  const [loadingConfirm, setLoadingConfirm] = useState(false);

  const filtered = data.filter((d) => {
    const matchSearch =
      d.numeroDocumento.toLowerCase().includes(search.toLowerCase()) ||
      d.numeroFactura.toLowerCase().includes(search.toLowerCase()) ||
      (d.proveedor?.nombre ?? "").toLowerCase().includes(search.toLowerCase());
    const matchEstado = filterEstado === "TODOS" || d.estado === filterEstado;
    return matchSearch && matchEstado;
  });

  const abrirConfirmacion = (doc: Documento, accion: AccionConfirmacion) => {
    setConfirm({ open: true, accion, documento: doc });
  };

  const ejecutarAccion = async () => {
    if (!confirm.documento) return;
    setLoadingConfirm(true);

    const res = await fetch(`/api/documentos/${confirm.documento.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accion: confirm.accion }),
    });
    const json = await res.json();
    setLoadingConfirm(false);

    if (!res.ok) {
      toast.error(json.error);
      setConfirm({ open: false, accion: "PAGAR", documento: null });
      return;
    }

    // El servidor devuelve el documento actualizado con su número de asiento.
    setData((prev) =>
      prev.map((d) => (d.id === confirm.documento!.id ? { ...d, ...json.data } : d))
    );

    const asiento = json.data?.asientoPagoId ?? json.data?.asientoRegistroId;
    const sufijo = asiento ? ` Asiento contable #${asiento}.` : "";

    if (confirm.accion === "PAGAR") {
      toast.success(`Documento pagado. Balance actualizado.${sufijo}`);
    } else {
      toast.success(`Documento revertido a Pendiente. Balance restaurado.${sufijo}`);
    }

    setConfirm({ open: false, accion: "PAGAR", documento: null });
  };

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
    setNuevoDialogOpen(false);
  };

  const totalFiltrado = filtered.reduce((acc, d) => acc + Number(d.monto), 0);
  const totalPendiente = filtered.filter((d) => d.estado === "PENDIENTE").reduce((acc, d) => acc + Number(d.monto), 0);

  return (
    <div className="space-y-4">
      {/* Filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-3 flex-wrap">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Buscar documento, factura, proveedor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 w-72"
            />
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
        <Button onClick={() => setNuevoDialogOpen(true)}>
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

      {/* Tabla */}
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
              <TableHead>Asiento</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-12 text-slate-400">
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
                    <div className="flex flex-col gap-0.5 text-[11px] font-mono leading-tight">
                      {d.asientoRegistroId ? (
                        <span className="text-slate-500" title="Asiento de registro">
                          R #{d.asientoRegistroId}
                        </span>
                      ) : null}
                      {d.asientoPagoId ? (
                        <span className="text-emerald-600" title="Asiento de pago">
                          P #{d.asientoPagoId}
                        </span>
                      ) : null}
                      {!d.asientoRegistroId && !d.asientoPagoId ? (
                        <span className="text-slate-300">—</span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {d.estado === "PENDIENTE" ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => abrirConfirmacion(d, "PAGAR")}
                          className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 gap-1.5"
                        >
                          <CheckCircle className="h-4 w-4" />
                          Pagar
                        </Button>
                      ) : esAdmin ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => abrirConfirmacion(d, "REVERTIR")}
                          className="text-slate-500 hover:text-amber-600 hover:bg-amber-50 gap-1.5"
                          title="Revertir a Pendiente"
                        >
                          <RotateCcw className="h-4 w-4" />
                          Revertir
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modal de confirmación */}
      <Dialog
        open={confirm.open}
        onOpenChange={(open) => {
          if (!loadingConfirm) setConfirm((c) => ({ ...c, open }));
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                confirm.accion === "PAGAR" ? "bg-emerald-100" : "bg-amber-100"
              }`}>
                <AlertTriangle className={`h-5 w-5 ${
                  confirm.accion === "PAGAR" ? "text-emerald-600" : "text-amber-600"
                }`} />
              </div>
              <DialogTitle>
                {confirm.accion === "PAGAR" ? "Confirmar Pago" : "Revertir a Pendiente"}
              </DialogTitle>
            </div>
            <DialogDescription className="text-slate-600">
              {confirm.accion === "PAGAR" ? (
                <>
                  ¿Está seguro que desea marcar este documento como <strong>Pagado</strong>?
                  El balance del proveedor se reducirá en{" "}
                  <strong className="text-emerald-700">{formatCurrency(confirm.documento?.monto ?? 0)}</strong>.
                </>
              ) : (
                <>
                  ¿Está seguro que desea revertir este documento a <strong>Pendiente</strong>?
                  El balance del proveedor aumentará nuevamente en{" "}
                  <strong className="text-amber-700">{formatCurrency(confirm.documento?.monto ?? 0)}</strong>.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {confirm.documento && (
            <div className="rounded-lg bg-slate-50 border px-4 py-3 text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">N° Documento</span>
                <span className="font-mono font-medium">{confirm.documento.numeroDocumento}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Proveedor</span>
                <span className="font-medium truncate max-w-[180px]">{confirm.documento.proveedor?.nombre}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Monto</span>
                <span className="font-bold text-slate-800">{formatCurrency(confirm.documento.monto)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Fecha</span>
                <span>{formatDate(confirm.documento.fechaDocumento)}</span>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 mt-1">
            <Button
              variant="outline"
              onClick={() => setConfirm({ open: false, accion: "PAGAR", documento: null })}
              disabled={loadingConfirm}
            >
              Cancelar
            </Button>
            <Button
              variant={confirm.accion === "PAGAR" ? "success" : "warning"}
              onClick={ejecutarAccion}
              disabled={loadingConfirm}
            >
              {loadingConfirm
                ? "Procesando..."
                : confirm.accion === "PAGAR"
                ? "Sí, marcar como Pagado"
                : "Sí, revertir a Pendiente"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal nuevo documento */}
      <Dialog open={nuevoDialogOpen} onOpenChange={setNuevoDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Registrar Documento por Pagar</DialogTitle>
          </DialogHeader>
          <DocumentoForm
            proveedores={proveedores}
            conceptos={conceptos}
            onSubmit={handleSubmit}
            onCancel={() => setNuevoDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
