import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Iniciando seed de la base de datos...");

  // Limpiar tablas en orden por FK
  await prisma.documento.deleteMany();
  await prisma.proveedor.deleteMany();
  await prisma.concepto.deleteMany();
  await prisma.usuario.deleteMany();

  // --- USUARIOS ---
  const adminHash = await bcrypt.hash("Admin123!", 12);
  const operHash = await bcrypt.hash("Oper123!", 12);

  const admin = await prisma.usuario.create({
    data: { nombre: "Administrador del Sistema", email: "admin@cxp.com", passwordHash: adminHash, rol: "ADMINISTRADOR", estado: "ACTIVO" },
  });

  const operador = await prisma.usuario.create({
    data: { nombre: "María González", email: "operador@cxp.com", passwordHash: operHash, rol: "OPERADOR", estado: "ACTIVO" },
  });

  console.log("✅ Usuarios creados:", admin.email, operador.email);

  // --- CONCEPTOS ---
  await prisma.concepto.createMany({
    data: [
      { descripcion: "Servicios Profesionales", estado: "ACTIVO" },
      { descripcion: "Compra de Mercancía", estado: "ACTIVO" },
      { descripcion: "Alquiler de Local", estado: "ACTIVO" },
      { descripcion: "Honorarios", estado: "ACTIVO" },
      { descripcion: "Suministros de Oficina", estado: "ACTIVO" },
      { descripcion: "Mantenimiento y Reparaciones", estado: "ACTIVO" },
    ],
  });

  const conceptosList = await prisma.concepto.findMany({ orderBy: { id: "asc" } });
  console.log("✅ Conceptos creados:", conceptosList.length);

  // --- PROVEEDORES ---
  const proveedoresData = [
    // RNCs verificados con dígito verificador correcto (algoritmo DGII)
    { nombre: "Distribuidora Nacional SRL",    tipoPersona: "JURIDICA", documento: "130153311" },
    { nombre: "Importadora del Caribe SA",     tipoPersona: "JURIDICA", documento: "101000023" },
    { nombre: "Suministros Corporativos SRL",  tipoPersona: "JURIDICA", documento: "102345619" },
    { nombre: "Constructora Quisqueya SA",     tipoPersona: "JURIDICA", documento: "400000171" },
    { nombre: "Servicios Tecnológicos DO SRL", tipoPersona: "JURIDICA", documento: "500000033" },
    // Cédulas dominicanas (11 dígitos — formato libre para personas físicas en el seed)
    { nombre: "Juan Carlos Pérez Rodríguez",  tipoPersona: "FISICA", documento: "00112345678" },
    { nombre: "Rosa María Santana",           tipoPersona: "FISICA", documento: "00223456789" },
    { nombre: "Luis Antonio Marte Díaz",      tipoPersona: "FISICA", documento: "00334567890" },
  ];

  for (const p of proveedoresData) {
    await prisma.proveedor.create({ data: { ...p, balance: 0, estado: "ACTIVO" } });
  }

  const proveedores = await prisma.proveedor.findMany({ orderBy: { id: "asc" } });
  console.log("✅ Proveedores creados:", proveedores.length);

  // --- DOCUMENTOS ---
  const hoy = new Date();
  const d = (days: number) => { const dt = new Date(hoy); dt.setDate(hoy.getDate() - days); return dt; };

  const documentosData = [
    { numeroDocumento: "DOC-2024-001", numeroFactura: "FAC-001", fechaDocumento: d(30), monto: 45000.00, estado: "PAGADO", proveedorId: proveedores[0].id, conceptoId: conceptosList[1].id },
    { numeroDocumento: "DOC-2024-002", numeroFactura: "FAC-002", fechaDocumento: d(30), monto: 18500.00, estado: "PENDIENTE", proveedorId: proveedores[0].id, conceptoId: conceptosList[1].id },
    { numeroDocumento: "DOC-2024-003", numeroFactura: "FAC-003", fechaDocumento: d(20), monto: 32000.00, estado: "PENDIENTE", proveedorId: proveedores[1].id, conceptoId: conceptosList[1].id },
    { numeroDocumento: "DOC-2024-004", numeroFactura: "FAC-004", fechaDocumento: d(20), monto: 12500.00, estado: "PAGADO", proveedorId: proveedores[1].id, conceptoId: conceptosList[0].id },
    { numeroDocumento: "DOC-2024-005", numeroFactura: "FAC-005", fechaDocumento: d(15), monto: 8750.00, estado: "PENDIENTE", proveedorId: proveedores[2].id, conceptoId: conceptosList[4].id },
    { numeroDocumento: "DOC-2024-006", numeroFactura: "FAC-006", fechaDocumento: d(15), monto: 25000.00, estado: "PAGADO", proveedorId: proveedores[3].id, conceptoId: conceptosList[3].id },
    { numeroDocumento: "DOC-2024-007", numeroFactura: "FAC-007", fechaDocumento: d(10), monto: 15000.00, estado: "PENDIENTE", proveedorId: proveedores[4].id, conceptoId: conceptosList[0].id },
    { numeroDocumento: "DOC-2024-008", numeroFactura: "FAC-008", fechaDocumento: d(10), monto: 75000.00, estado: "PENDIENTE", proveedorId: proveedores[5].id, conceptoId: conceptosList[2].id },
    { numeroDocumento: "DOC-2024-009", numeroFactura: "FAC-009", fechaDocumento: d(5), monto: 9200.00, estado: "PENDIENTE", proveedorId: proveedores[6].id, conceptoId: conceptosList[3].id },
    { numeroDocumento: "DOC-2024-010", numeroFactura: "FAC-010", fechaDocumento: d(5), monto: 42000.00, estado: "PENDIENTE", proveedorId: proveedores[7].id, conceptoId: conceptosList[0].id },
    { numeroDocumento: "DOC-2024-011", numeroFactura: "FAC-011", fechaDocumento: d(5), monto: 6800.00, estado: "PAGADO", proveedorId: proveedores[2].id, conceptoId: conceptosList[4].id },
    { numeroDocumento: "DOC-2024-012", numeroFactura: "FAC-012", fechaDocumento: hoy, monto: 19500.00, estado: "PENDIENTE", proveedorId: proveedores[0].id, conceptoId: conceptosList[5].id },
    { numeroDocumento: "DOC-2024-013", numeroFactura: "FAC-013", fechaDocumento: hoy, monto: 33000.00, estado: "PENDIENTE", proveedorId: proveedores[1].id, conceptoId: conceptosList[1].id },
    { numeroDocumento: "DOC-2024-014", numeroFactura: "FAC-014", fechaDocumento: hoy, monto: 11200.00, estado: "PENDIENTE", proveedorId: proveedores[7].id, conceptoId: conceptosList[0].id },
    { numeroDocumento: "DOC-2024-015", numeroFactura: "FAC-015", fechaDocumento: hoy, monto: 28500.00, estado: "PAGADO", proveedorId: proveedores[5].id, conceptoId: conceptosList[2].id },
  ];

  for (const doc of documentosData) {
    await prisma.documento.create({ data: doc });
  }

  console.log("✅ Documentos creados:", documentosData.length);

  // Recalcular balances (suma de PENDIENTES por proveedor)
  const pendientes = await prisma.documento.findMany({ where: { estado: "PENDIENTE" } });
  const balanceMap: Record<number, number> = {};
  for (const doc of pendientes) {
    balanceMap[doc.proveedorId] = (balanceMap[doc.proveedorId] || 0) + Number(doc.monto);
  }

  for (const [provId, balance] of Object.entries(balanceMap)) {
    await prisma.proveedor.update({ where: { id: Number(provId) }, data: { balance } });
  }

  console.log("✅ Balances de proveedores actualizados.");
  console.log("\n🎉 Seed completado exitosamente.");
  console.log("\nCredenciales de acceso:");
  console.log("  ADMINISTRADOR → email: admin@cxp.com     | contraseña: Admin123!");
  console.log("  OPERADOR      → email: operador@cxp.com  | contraseña: Oper123!");
}

main()
  .catch((e) => { console.error("❌ Error en seed:", e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
