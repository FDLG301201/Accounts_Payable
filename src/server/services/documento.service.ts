import { prisma } from "@/lib/prisma";
import { documentoRepository, DocumentoFiltros } from "@/server/repositories/documento.repository";
import { proveedorRepository } from "@/server/repositories/proveedor.repository";
import { documentoSchema } from "@/types/schemas";
import { crearAsiento, despertarServicio, CUENTAS } from "@/lib/contabilidad";

/**
 * Opciones de la transacción interactiva de Prisma.
 *
 * El POST al WS de contabilidad ocurre DENTRO de la transacción para garantizar
 * atomicidad: si el asiento falla, se revierten el documento y el balance.
 * Por eso el timeout es holgado (el servidor de contabilidad es gratuito).
 * El cold start se absorbe fuera de la transacción con `despertarServicio()`.
 */
const TX_OPTS = { timeout: 30_000, maxWait: 10_000 };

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

    // Absorbe el cold start (~50s) ANTES de abrir la transacción, para no
    // mantener bloqueos en SQL Server mientras el WS despierta.
    await despertarServicio();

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
      });

      await tx.proveedor.update({
        where: { id: data.proveedorId },
        data: { balance: { increment: data.monto } },
      });

      // Asiento de registro: nace la obligación con el proveedor.
      //   DÉBITO  101 Caja General
      //   CRÉDITO 201 Cuentas por Pagar  (aumenta el pasivo)
      // Si esto lanza, toda la transacción se revierte.
      const asiento = await crearAsiento({
        cuentaDebitoId: CUENTAS.CAJA_GENERAL,
        cuentaCreditoId: CUENTAS.CUENTAS_POR_PAGAR,
        descripcion: `Registro CxP ${data.numeroDocumento} - ${proveedor.nombre} (${concepto.descripcion})`,
        monto: data.monto,
      });

      return tx.documento.update({
        where: { id: documento.id },
        data: { asientoRegistroId: asiento.numeroAsiento },
        include: { proveedor: true, concepto: true },
      });
    }, TX_OPTS);
  },

  marcarPagado: async (id: number) => {
    const doc = await documentoService.obtener(id);
    if (doc.estado === "PAGADO") throw new Error("El documento ya está marcado como pagado");

    await despertarServicio();

    return prisma.$transaction(async (tx) => {
      await tx.documento.update({ where: { id }, data: { estado: "PAGADO" } });

      await tx.proveedor.update({
        where: { id: doc.proveedorId },
        data: { balance: { decrement: Number(doc.monto) } },
      });

      // Asiento de pago: se salda la obligación y sale el efectivo.
      //   DÉBITO  201 Cuentas por Pagar  (disminuye el pasivo)
      //   CRÉDITO 101 Caja General
      const asiento = await crearAsiento({
        cuentaDebitoId: CUENTAS.CUENTAS_POR_PAGAR,
        cuentaCreditoId: CUENTAS.CAJA_GENERAL,
        descripcion: `Pago CxP ${doc.numeroDocumento} - ${doc.proveedor.nombre}`,
        monto: Number(doc.monto),
      });

      return tx.documento.update({
        where: { id },
        data: { asientoPagoId: asiento.numeroAsiento },
        include: { proveedor: true, concepto: true },
      });
    }, TX_OPTS);
  },

  revertirAPendiente: async (id: number) => {
    const doc = await documentoService.obtener(id);
    if (doc.estado === "PENDIENTE") throw new Error("El documento ya está en estado pendiente");

    await despertarServicio();

    return prisma.$transaction(async (tx) => {
      await tx.documento.update({ where: { id }, data: { estado: "PENDIENTE" } });

      // Al revertir, el balance del proveedor vuelve a aumentar.
      await tx.proveedor.update({
        where: { id: doc.proveedorId },
        data: { balance: { increment: Number(doc.monto) } },
      });

      // Asiento de reversión: contra-asiento que anula el pago.
      //   DÉBITO  101 Caja General        (regresa el efectivo)
      //   CRÉDITO 201 Cuentas por Pagar   (renace el pasivo)
      const asiento = await crearAsiento({
        cuentaDebitoId: CUENTAS.CAJA_GENERAL,
        cuentaCreditoId: CUENTAS.CUENTAS_POR_PAGAR,
        descripcion: `Reversion pago CxP ${doc.numeroDocumento} - ${doc.proveedor.nombre}`,
        monto: Number(doc.monto),
      });

      return tx.documento.update({
        where: { id },
        data: { asientoPagoId: null, asientoRegistroId: asiento.numeroAsiento },
        include: { proveedor: true, concepto: true },
      });
    }, TX_OPTS);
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
