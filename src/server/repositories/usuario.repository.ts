import { prisma } from "@/lib/prisma";

export const usuarioRepository = {
  findAll: () =>
    prisma.usuario.findMany({
      select: { id: true, nombre: true, email: true, rol: true, estado: true, creadoEn: true, actualizadoEn: true },
      orderBy: { nombre: "asc" },
    }),

  findById: (id: number) =>
    prisma.usuario.findUnique({
      where: { id },
      select: { id: true, nombre: true, email: true, rol: true, estado: true, creadoEn: true, actualizadoEn: true },
    }),

  findByEmail: (email: string) =>
    prisma.usuario.findUnique({ where: { email } }),

  create: (data: { nombre: string; email: string; passwordHash: string; rol: string }) =>
    prisma.usuario.create({
      data,
      select: { id: true, nombre: true, email: true, rol: true, estado: true, creadoEn: true, actualizadoEn: true },
    }),

  update: (id: number, data: { nombre?: string; email?: string; passwordHash?: string; rol?: string; estado?: string }) =>
    prisma.usuario.update({
      where: { id },
      data,
      select: { id: true, nombre: true, email: true, rol: true, estado: true, creadoEn: true, actualizadoEn: true },
    }),

  countAdmins: () =>
    prisma.usuario.count({ where: { rol: "ADMINISTRADOR", estado: "ACTIVO" } }),
};
