"use client";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { RefreshCw, Loader2, CheckCircle2, AlertTriangle, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";

interface Asiento {
  numeroAsiento: number | null;
  fecha: string;
  descripcion: string;
  auxiliar: string;
  cuentaDebito: string;
  cuentaCredito: string;
  monto: number;
  estado: string;
  cuadrado: boolean;
}

interface Resumen {
  cantidad: number;
  totalDebitado: number;
  descuadrados: number;
  auxiliarId: number;
}

export function AsientosView() {
  const [asientos, setAsientos] = useState<Asiento[]>([]);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/contabilidad/entradas");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "No se pudo consultar contabilidad");
        setAsientos([]);
        setResumen(null);
        return false;
      }
      setAsientos(json.data);
      setResumen(json.resumen);
      return true;
    } catch {
      setError("Error de red al consultar el servicio de contabilidad");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const refrescar = async () => {
    const ok = await cargar();
    if (ok) toast.success("Asientos actualizados");
  };

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Filtrado en el servicio central por{" "}
          <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">auxiliarId={resumen?.auxiliarId ?? 4}</span>{" "}
          — solo asientos de Cuentas por Pagar
        </p>
        <Button variant="outline" onClick={refrescar} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Refrescar
        </Button>
      </div>

      {/* Resumen */}
      {resumen && !error && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Asientos de CxP</p>
              <p className="text-2xl font-bold text-slate-800">{resumen.cantidad}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Monto total</p>
              <p className="text-2xl font-bold text-indigo-600">{formatCurrency(resumen.totalDebitado)}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <p className="text-xs text-slate-500">Partida doble</p>
              <p
                className={`text-2xl font-bold ${
                  resumen.descuadrados === 0 ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {resumen.descuadrados === 0 ? "Cuadrada" : `${resumen.descuadrados} descuadrados`}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-800">No se pudo conectar con contabilidad</p>
            <p className="text-sm text-red-600 mt-0.5">{error}</p>
            <p className="text-xs text-red-500 mt-1.5">
              El servidor gratuito tarda ~50 s en despertar tras inactividad. Intente refrescar.
            </p>
          </div>
        </div>
      )}

      {/* Tabla */}
      <div className="rounded-lg border bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="w-24">Asiento</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Cuenta Débito</TableHead>
              <TableHead>Cuenta Crédito</TableHead>
              <TableHead className="text-right">Monto</TableHead>
              <TableHead className="w-20">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-16 text-slate-400">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-3" />
                  Consultando el sistema de contabilidad…
                  <p className="text-xs mt-1">La primera consulta puede tardar ~50 s (cold start)</p>
                </TableCell>
              </TableRow>
            ) : asientos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-16 text-slate-400">
                  <BookOpen className="h-8 w-8 mx-auto mb-3 opacity-40" />
                  {error ? "Sin datos disponibles." : "Aún no hay asientos contables generados por CxP."}
                </TableCell>
              </TableRow>
            ) : (
              asientos.map((a, i) => (
                <TableRow key={`${a.numeroAsiento ?? "s"}-${i}`}>
                  <TableCell className="font-mono text-sm font-semibold text-indigo-700">
                    {a.numeroAsiento != null ? `#${a.numeroAsiento}` : "—"}
                  </TableCell>
                  <TableCell className="text-sm text-slate-600">{formatDate(a.fecha)}</TableCell>
                  <TableCell className="text-sm max-w-[320px] truncate" title={a.descripcion}>
                    {a.descripcion}
                  </TableCell>
                  <TableCell className="text-sm text-slate-700">{a.cuentaDebito}</TableCell>
                  <TableCell className="text-sm text-slate-700">{a.cuentaCredito}</TableCell>
                  <TableCell className="text-right font-semibold">{formatCurrency(a.monto)}</TableCell>
                  <TableCell>
                    {a.cuadrado ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 text-xs" title="Débitos = Créditos">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        OK
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-600 text-xs" title="El asiento no cuadra">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Rev.
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
