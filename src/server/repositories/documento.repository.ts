import { prisma } from "@/lib/prisma";

export interface DocumentoFiltros {
  proveedorId?: number;
  conceptoId?: number;
  estado?: string;
  fechaDesde?: Date;
  fechaHasta?: Date;
}

export const documentoRepository = {
  findAll: (filtros: DocumentoFiltros = {}) =>
    prisma.documento.findMany({
      where: {
        ...(filtros.proveedorId && { proveedorId: filtros.proveedorId }),
        ...(filtros.conceptoId && { conceptoId: filtros.conceptoId }),
        ...(filtros.estado && { estado: filtros.estado }),
        ...(filtros.fechaDesde || filtros.fechaHasta
          ? {
              fechaDocumento: {
                ...(filtros.fechaDesde && { gte: filtros.fechaDesde }),
                ...(filtros.fechaHasta && { lte: filtros.fechaHasta }),
              },
            }
          : {}),
      },
      include: { proveedor: true, concepto: true },
      orderBy: { fechaRegistro: "desc" },
    }),

  findById: (id: number) =>
    prisma.documento.findUnique({
      where: { id },
      include: { proveedor: true, concepto: true },
    }),

  findByNumero: (numeroDocumento: string) =>
    prisma.documento.findUnique({ where: { numeroDocumento } }),

  create: (data: {
    numeroDocumento: string;
    numeroFactura: string;
    fechaDocumento: Date;
    monto: number;
    proveedorId: number;
    conceptoId: number;
  }) => prisma.documento.create({ data: { ...data, estado: "PENDIENTE" }, include: { proveedor: true, concepto: true } }),

  updateEstado: (id: number, estado: string) =>
    prisma.documento.update({ where: { id }, data: { estado } }),

  kpiTotalPorPagar: () =>
    prisma.documento.aggregate({
      where: { estado: "PENDIENTE" },
      _sum: { monto: true },
    }),

  kpiDocumentosPendientes: () =>
    prisma.documento.count({ where: { estado: "PENDIENTE" } }),

  kpiMontoPagadoMes: () => {
    const inicio = new Date();
    inicio.setDate(1);
    inicio.setHours(0, 0, 0, 0);
    return prisma.documento.aggregate({
      where: { estado: "PAGADO", actualizadoEn: { gte: inicio } },
      _sum: { monto: true },
    });
  },
};
