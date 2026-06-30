import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { documentoService } from "@/server/services/documento.service";
import { proveedorRepository } from "@/server/repositories/proveedor.repository";
import ExcelJS from "exceljs";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const exportFormat = searchParams.get("export");

  const filtros = {
    proveedorId: searchParams.get("proveedorId") ? Number(searchParams.get("proveedorId")) : undefined,
    conceptoId: searchParams.get("conceptoId") ? Number(searchParams.get("conceptoId")) : undefined,
    estado: (searchParams.get("estado") as any) || undefined,
    fechaDesde: searchParams.get("fechaDesde") ? new Date(searchParams.get("fechaDesde")!) : undefined,
    fechaHasta: searchParams.get("fechaHasta") ? new Date(searchParams.get("fechaHasta")!) : undefined,
  };

  const documentos = await documentoService.listar(filtros);

  if (exportFormat === "excel") {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Reporte C×P");

    sheet.mergeCells("A1:G1");
    sheet.getCell("A1").value = "SISTEMA DE CUENTAS POR PAGAR — REPORTE";
    sheet.getCell("A1").font = { bold: true, size: 14 };
    sheet.getCell("A1").alignment = { horizontal: "center" };

    sheet.mergeCells("A2:G2");
    sheet.getCell("A2").value = `Generado: ${new Date().toLocaleString("es-DO")}`;
    sheet.getCell("A2").alignment = { horizontal: "center" };

    sheet.addRow([]);

    const headerRow = sheet.addRow([
      "N° Documento", "N° Factura", "Fecha Documento", "Proveedor", "Concepto", "Monto (RD$)", "Estado",
    ]);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A5F" } };
      cell.border = { bottom: { style: "thin" } };
    });

    let totalPendiente = 0;
    let totalPagado = 0;

    documentos.forEach((doc) => {
      const monto = Number(doc.monto);
      const row = sheet.addRow([
        doc.numeroDocumento,
        doc.numeroFactura,
        new Date(doc.fechaDocumento).toLocaleDateString("es-DO"),
        doc.proveedor?.nombre ?? "",
        doc.concepto?.descripcion ?? "",
        monto,
        doc.estado,
      ]);
      row.getCell(6).numFmt = '#,##0.00';
      row.getCell(7).font = {
        color: { argb: doc.estado === "PENDIENTE" ? "FFD97706" : "FF059669" },
        bold: true,
      };
      if (doc.estado === "PENDIENTE") totalPendiente += monto;
      else totalPagado += monto;
    });

    sheet.addRow([]);
    const totalRow = sheet.addRow(["", "", "", "", "TOTAL PENDIENTE:", totalPendiente, ""]);
    totalRow.getCell(5).font = { bold: true };
    totalRow.getCell(6).numFmt = '#,##0.00';
    totalRow.getCell(6).font = { bold: true, color: { argb: "FFD97706" } };

    const totalPagadoRow = sheet.addRow(["", "", "", "", "TOTAL PAGADO:", totalPagado, ""]);
    totalPagadoRow.getCell(5).font = { bold: true };
    totalPagadoRow.getCell(6).numFmt = '#,##0.00';
    totalPagadoRow.getCell(6).font = { bold: true, color: { argb: "FF059669" } };

    sheet.columns = [
      { width: 18 }, { width: 14 }, { width: 18 }, { width: 30 }, { width: 25 }, { width: 16 }, { width: 12 },
    ];

    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="reporte-cxp-${Date.now()}.xlsx"`,
      },
    });
  }

  // Balances por proveedor
  const proveedores = await proveedorRepository.findAll(true);
  const balances = proveedores.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    balance: Number(p.balance),
  }));

  const total = documentos.reduce((acc, d) => acc + Number(d.monto), 0);
  const totalPendiente = documentos.filter((d) => d.estado === "PENDIENTE").reduce((acc, d) => acc + Number(d.monto), 0);
  const totalPagado = documentos.filter((d) => d.estado === "PAGADO").reduce((acc, d) => acc + Number(d.monto), 0);

  return NextResponse.json({
    data: documentos,
    resumen: { total, totalPendiente, totalPagado, cantidad: documentos.length },
    balances,
  });
}
