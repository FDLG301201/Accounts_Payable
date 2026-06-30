import bcrypt from "bcryptjs";
import { usuarioRepository } from "@/server/repositories/usuario.repository";
import { usuarioSchema } from "@/types/schemas";

export const usuarioService = {
  listar: () => usuarioRepository.findAll(),

  obtener: async (id: number) => {
    const user = await usuarioRepository.findById(id);
    if (!user) throw new Error("Usuario no encontrado");
    return user;
  },

  crear: async (input: unknown) => {
    const data = usuarioSchema.parse(input);
    if (!data.password) throw new Error("La contraseña es requerida para nuevos usuarios");

    const existente = await usuarioRepository.findByEmail(data.email);
    if (existente) throw new Error("Ya existe un usuario con ese email");

    const passwordHash = await bcrypt.hash(data.password, 12);
    return usuarioRepository.create({ nombre: data.nombre, email: data.email, passwordHash, rol: data.rol });
  },

  actualizar: async (id: number, input: unknown) => {
    const usuario = await usuarioService.obtener(id);
    const data = usuarioSchema.parse(input);

    if (data.email !== usuario.email) {
      const existente = await usuarioRepository.findByEmail(data.email);
      if (existente) throw new Error("Ya existe un usuario con ese email");
    }

    const updateData: Record<string, unknown> = {
      nombre: data.nombre,
      email: data.email,
      rol: data.rol,
      estado: data.estado ?? "ACTIVO",
    };

    if (data.password) {
      updateData.passwordHash = await bcrypt.hash(data.password, 12);
    }

    return usuarioRepository.update(id, updateData as any);
  },

  cambiarEstado: async (id: number, estado: string) => {
    const user = await usuarioService.obtener(id);
    if (estado === "INACTIVO" && user.rol === "ADMINISTRADOR") {
      const countAdmins = await usuarioRepository.countAdmins();
      if (countAdmins <= 1) throw new Error("No se puede inactivar el único administrador activo");
    }
    return usuarioRepository.update(id, { estado });
  },
};
