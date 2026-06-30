import { prisma } from "@/lib/prisma";

export const conceptoRepository = {
  findAll: (includeInactive = false) =>
    prisma.concepto.findMany({
      where: includeInactive ? undefined : { estado: "ACTIVO" },
      include: { _count: { select: { documentos: true } } },
      orderBy: { descripcion: "asc" },
    }),

  findById: (id: number) =>
    prisma.concepto.findUnique({
      where: { id },
      include: { _count: { select: { documentos: true } } },
    }),

  create: (data: { descripcion: string }) =>
    prisma.concepto.create({ data }),

  update: (id: number, data: { descripcion?: string; estado?: string }) =>
    prisma.concepto.update({ where: { id }, data }),

  hasDocuments: async (id: number): Promise<boolean> => {
    const count = await prisma.documento.count({ where: { conceptoId: id } });
    return count > 0;
  },
};
