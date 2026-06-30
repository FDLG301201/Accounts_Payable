"use client";
import { useState } from "react";
import { Search, Download, FileSpreadsheet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Proveedor { id: number; nombre: string; balance: number; }
interface Concepto { id: number; descripcion: string; }

interface ReporteViewProps {
  proveedores: Proveedor[];
  conceptos: Concepto[];
}

interface Documento {
  id: number;
  numeroDocumento: string;
  numeroFactura: string;
  fechaDocumento: string;
  monto: number;
  estado: string;
  proveedor?: { nombre: string };
  concepto?: { descripcion: string };
}

interface Resumen {
  total: number;
  totalPendiente: number;
  totalPagado: number;
  cantidad: number;
}

export function ReporteView({ proveedores, conceptos }: ReporteViewProps) {
  const [filtros, setFiltros] = useState({
    proveedorId: "",
    conceptoId: "",
    estado: "",
    fechaDesde: "",
    fechaHasta: "",
  });
  const [resultados, setResultados] = useState<Documento[] | null>(null);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [balances, setBalances] = useState<Proveedor[]>([]);
  const [loading, setLoading] = useState(false);

  const buildParams = () => {
    const params = new URLSearchParams();
    if (filtros.proveedorId && filtros.proveedorId !== "TODOS") params.set("proveedorId", filtros.proveedorId);
    if (filtros.conceptoId && filtros.conceptoId !== "TODOS") params.set("conceptoId", filtros.conceptoId);
    if (filtros.estado && filtros.estado !== "TODOS") params.set("estado", filtros.estado);
    if (filtros.fechaDesde) params.set("fechaDesde", filtros.fechaDesde);
    if (filtros.fechaHasta) params.set("fechaHasta", filtros.fechaHasta);
    return params;
  };

  const buscar = async () => {
    setLoading(true);
    const params = buildParams();
    const res = await fetch(`/api/reportes?${params}`);
    const json = await res.json();
    setLoading(false);
    if (res.ok) {
      setResultados(json.data);
      setResumen(json.resumen);
      setBalances(json.balances);
    }
  };

  const exportarExcel = () => {
    const params = buildParams();
    params.set("export", "excel");
    window.open(`/api/reportes?${params}`, "_blank");
  };

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filtros de Consulta</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
            <div className="space-y-1.5">
              <Label>Proveedor</Label>
              <Select value={filtros.proveedorId} onValueChange={(v) => setFiltros((f) => ({ ...f, proveedorId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los proveedores" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TODOS">Todos</SelectItem>
                  {proveedores.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>{p.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Concepto</Label>
              <Select value={filtros.conceptoId} onValueChange={(v) => setFiltros((f) => ({ ...f, conceptoId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los conceptos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TODOS">Todos</SelectItem>
                  {conceptos.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.descripcion}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Estado</Label>
              <Select value={filtros.estado} onValueChange={(v) => setFiltros((f) => ({ ...f, estado: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos los estados" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TODOS">Todos</SelectItem>
                  <SelectItem value="PENDIENTE">Pendiente</SelectItem>
                  <SelectItem value="PAGADO">Pagado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Fecha Desde</Label>
              <Input type="date" value={filtros.fechaDesde} onChange={(e) => setFiltros((f) => ({ ...f, fechaDesde: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Fecha Hasta</Label>
              <Input type="date" value={filtros.fechaHasta} onChange={(e) => setFiltros((f) => ({ ...f, fechaHasta: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-3">
            <Button onClick={buscar} disabled={loading}>
              <Search className="h-4 w-4" />
              {loading ? "Consultando..." : "Consultar"}
            </Button>
            {resultados && (
              <Button variant="outline" onClick={exportarExcel}>
                <FileSpreadsheet className="h-4 w-4" />
                Exportar Excel
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Resumen */}
      {resumen && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Documentos", value: resumen.cantidad.toString(), color: "text-slate-700" },
            { label: "Total", value: formatCurrency(resumen.total), color: "text-slate-700" },
            { label: "Pendiente", value: formatCurrency(resumen.totalPendiente), color: "text-amber-600" },
            { label: "Pagado", value: formatCurrency(resumen.totalPagado), color: "text-emerald-600" },
          ].map((s) => (
            <div key={s.label} className="rounded-lg border bg-white px-4 py-3 shadow-sm">
              <p className="text-xs text-slate-500">{s.label}</p>
              <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Balances por proveedor */}
      {balances.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Balances por Proveedor</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {balances
                .filter((b) => b.balance > 0)
                .sort((a, b) => b.balance - a.balance)
                .map((b) => (
                  <div key={b.id} className="flex items-center justify-between rounded-lg border px-4 py-3">
                    <span className="text-sm font-medium text-slate-700 truncate">{b.nombre}</span>
                    <span className="text-sm font-bold text-amber-600 ml-2 shrink-0">{formatCurrency(b.balance)}</span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabla de resultados */}
      {resultados && (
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
              </TableRow>
            </TableHeader>
            <TableBody>
              {resultados.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-slate-400">
                    No se encontraron documentos con los filtros seleccionados.
                  </TableCell>
                </TableRow>
              ) : (
                resultados.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-mono text-sm">{d.numeroDocumento}</TableCell>
                    <TableCell className="font-mono text-sm text-slate-600">{d.numeroFactura}</TableCell>
                    <TableCell className="text-sm">{formatDate(d.fechaDocumento)}</TableCell>
                    <TableCell className="text-sm max-w-[150px] truncate">{d.proveedor?.nombre}</TableCell>
                    <TableCell className="text-sm text-slate-600">{d.concepto?.descripcion}</TableCell>
                    <TableCell className="font-semibold">{formatCurrency(d.monto)}</TableCell>
                    <TableCell>
                      <Badge variant={d.estado === "PENDIENTE" ? "warning" : "success"}>
                        {d.estado === "PENDIENTE" ? "Pendiente" : "Pagado"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
