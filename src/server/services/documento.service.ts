import { prisma } from "@/lib/prisma";
import { documentoRepository, DocumentoFiltros } from "@/server/repositories/documento.repository";
import { proveedorRepository } from "@/server/repositories/proveedor.repository";
import { documentoSchema } from "@/types/schemas";

export const documentoService = {
  listar: (filtros: DocumentoFiltros = {}) => documentoRepository.findAll(filtros),

  obtener: async (id: number) => {
    const doc = await documentoRepository.findById(id);
    if (!doc) throw new Error("Documento no encontrado");
    return doc;
  },

  crear: async (input: unknown) => {
    const data = documentoSchema.parse(input);

    const existente = await documentoRepository.findByNumero(data.numeroDocumento);
    if (existente) throw new Error("Ya existe un documento con ese número");

    const proveedor = await proveedorRepository.findById(data.proveedorId);
    if (!proveedor) throw new Error("Proveedor no encontrado");
    if (proveedor.estado !== "ACTIVO") throw new Error("No se pueden registrar documentos para proveedores inactivos");

    const concepto = await prisma.concepto.findUnique({ where: { id: data.conceptoId } });
    if (!concepto) throw new Error("Concepto no encontrado");
    if (concepto.estado !== "ACTIVO") throw new Error("No se pueden registrar documentos para conceptos inactivos");

    return prisma.$transaction(async (tx) => {
      const documento = await tx.documento.create({
        data: {
          numeroDocumento: data.numeroDocumento,
          numeroFactura: data.numeroFactura,
          fechaDocumento: new Date(data.fechaDocumento),
          monto: data.monto,
          proveedorId: data.proveedorId,
          conceptoId: data.conceptoId,
          estado: "PENDIENTE",
        },
        include: { proveedor: true, concepto: true },
      });

      await tx.proveedor.update({
        where: { id: data.proveedorId },
        data: { balance: { increment: data.monto } },
      });

      return documento;
    });
  },

  marcarPagado: async (id: number) => {
    const doc = await documentoService.obtener(id);
    if (doc.estado === "PAGADO") throw new Error("El documento ya está marcado como pagado");

    return prisma.$transaction(async (tx) => {
      const actualizado = await tx.documento.update({
        where: { id },
        data: { estado: "PAGADO" },
        include: { proveedor: true, concepto: true },
      });

      await tx.proveedor.update({
        where: { id: doc.proveedorId },
        data: { balance: { decrement: Number(doc.monto) } },
      });

      return actualizado;
    });
  },

  revertirAPendiente: async (id: number) => {
    const doc = await documentoService.obtener(id);
    if (doc.estado === "PENDIENTE") throw new Error("El documento ya está en estado pendiente");

    return prisma.$transaction(async (tx) => {
      const actualizado = await tx.documento.update({
        where: { id },
        data: { estado: "PENDIENTE" },
        include: { proveedor: true, concepto: true },
      });

      // Al revertir, el balance del proveedor vuelve a aumentar
      await tx.proveedor.update({
        where: { id: doc.proveedorId },
        data: { balance: { increment: Number(doc.monto) } },
      });

      return actualizado;
    });
  },

  kpis: async () => {
    const [totalPorPagar, documentosPendientes, montoPagadoMes, proveedoresActivos] = await Promise.all([
      documentoRepository.kpiTotalPorPagar(),
      documentoRepository.kpiDocumentosPendientes(),
      documentoRepository.kpiMontoPagadoMes(),
      prisma.proveedor.count({ where: { estado: "ACTIVO" } }),
    ]);

    return {
      totalPorPagar: Number(totalPorPagar._sum.monto ?? 0),
      documentosPendientes,
      montoPagadoMes: Number(montoPagadoMes._sum.monto ?? 0),
      proveedoresActivos,
    };
  },
};
