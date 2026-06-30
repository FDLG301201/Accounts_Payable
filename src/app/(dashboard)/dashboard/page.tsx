import { auth } from "@/lib/auth";
import { documentoService } from "@/server/services/documento.service";
import { Topbar } from "@/components/layout/topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import {
  DollarSign, Building2, FileText, TrendingUp, ArrowRight,
} from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await auth();
  const kpis = await documentoService.kpis();

  const cards = [
    {
      title: "Total por Pagar",
      value: formatCurrency(kpis.totalPorPagar),
      description: "Suma de documentos pendientes",
      icon: DollarSign,
      color: "text-amber-600",
      bg: "bg-amber-50",
    },
    {
      title: "Proveedores Activos",
      value: kpis.proveedoresActivos.toString(),
      description: "Proveedores con estado activo",
      icon: Building2,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
    {
      title: "Documentos Pendientes",
      value: kpis.documentosPendientes.toString(),
      description: "Facturas sin pagar",
      icon: FileText,
      color: "text-orange-600",
      bg: "bg-orange-50",
    },
    {
      title: "Pagado Este Mes",
      value: formatCurrency(kpis.montoPagadoMes),
      description: "Monto pagado en el mes actual",
      icon: TrendingUp,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
  ];

  const accesos = [
    { href: "/documentos/nuevo", label: "Registrar Documento", desc: "Ingresar nueva factura por pagar" },
    { href: "/proveedores", label: "Ver Proveedores", desc: "Gestión de proveedores y balances" },
    { href: "/reportes", label: "Generar Reporte", desc: "Consultas y exportación a Excel" },
    { href: "/conceptos", label: "Gestionar Conceptos", desc: "Administrar conceptos de pago" },
  ];

  return (
    <div className="flex flex-col">
      <Topbar title="Dashboard" userName={session?.user.name ?? ""} userRole={session?.user.role} />
      <main className="flex-1 p-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.title} className="border-0 shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-slate-600">{card.title}</CardTitle>
                    <div className={`h-9 w-9 rounded-lg ${card.bg} flex items-center justify-center`}>
                      <Icon className={`h-5 w-5 ${card.color}`} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-slate-800">{card.value}</p>
                  <p className="text-xs text-slate-500 mt-1">{card.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Accesos rápidos */}
        <div>
          <h2 className="text-sm font-semibold text-slate-700 mb-3">Accesos Rápidos</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {accesos.map((a) => (
              <Link key={a.href} href={a.href}>
                <Card className="border-0 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-700 group-hover:text-indigo-700">{a.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{a.desc}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* Resumen del sistema */}
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Resumen del Sistema</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
              <div className="text-center">
                <p className="text-3xl font-bold text-amber-600">{formatCurrency(kpis.totalPorPagar)}</p>
                <p className="text-xs text-slate-500 mt-1">Por pagar</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-indigo-600">{kpis.proveedoresActivos}</p>
                <p className="text-xs text-slate-500 mt-1">Proveedores</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-orange-600">{kpis.documentosPendientes}</p>
                <p className="text-xs text-slate-500 mt-1">Pendientes</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold text-emerald-600">{formatCurrency(kpis.montoPagadoMes)}</p>
                <p className="text-xs text-slate-500 mt-1">Pagado este mes</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
