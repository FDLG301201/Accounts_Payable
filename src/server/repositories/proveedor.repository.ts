import { prisma } from "@/lib/prisma";

export const proveedorRepository = {
  findAll: (includeInactive = false) =>
    prisma.proveedor.findMany({
      where: includeInactive ? undefined : { estado: "ACTIVO" },
      include: { _count: { select: { documentosPagar: true } } },
      orderBy: { nombre: "asc" },
    }),

  findById: (id: number) =>
    prisma.proveedor.findUnique({
      where: { id },
      include: { _count: { select: { documentosPagar: true } } },
    }),

  findByDocumento: (documento: string) =>
    prisma.proveedor.findUnique({ where: { documento } }),

  create: (data: { nombre: string; tipoPersona: string; documento: string }) =>
    prisma.proveedor.create({ data }),

  update: (id: number, data: { nombre?: string; tipoPersona?: string; documento?: string; estado?: string }) =>
    prisma.proveedor.update({ where: { id }, data }),

  updateBalance: (id: number, balance: number) =>
    prisma.proveedor.update({ where: { id }, data: { balance } }),

  hasDocuments: async (id: number): Promise<boolean> => {
    const count = await prisma.documento.count({ where: { proveedorId: id } });
    return count > 0;
  },

  recalcularBalance: async (id: number) => {
    const result = await prisma.documento.aggregate({
      where: { proveedorId: id, estado: "PENDIENTE" },
      _sum: { monto: true },
    });
    const balance = Number(result._sum.monto ?? 0);
    return prisma.proveedor.update({ where: { id }, data: { balance } });
  },
};
