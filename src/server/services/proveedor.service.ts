import { proveedorRepository } from "@/server/repositories/proveedor.repository";
import { proveedorSchema } from "@/types/schemas";

export const proveedorService = {
  listar: (includeInactive = false) => proveedorRepository.findAll(includeInactive),

  obtener: async (id: number) => {
    const prov = await proveedorRepository.findById(id);
    if (!prov) throw new Error("Proveedor no encontrado");
    return prov;
  },

  crear: async (input: unknown) => {
    const data = proveedorSchema.parse(input);
    const existente = await proveedorRepository.findByDocumento(data.documento);
    if (existente) throw new Error("Ya existe un proveedor con ese documento");
    return proveedorRepository.create({
      nombre: data.nombre,
      tipoPersona: data.tipoPersona,
      documento: data.documento,
    });
  },

  actualizar: async (id: number, input: unknown) => {
    const proveedor = await proveedorService.obtener(id);
    const data = proveedorSchema.parse(input);
    if (data.documento !== proveedor.documento) {
      const existente = await proveedorRepository.findByDocumento(data.documento);
      if (existente) throw new Error("Ya existe un proveedor con ese documento");
    }
    return proveedorRepository.update(id, {
      nombre: data.nombre,
      tipoPersona: data.tipoPersona,
      documento: data.documento,
    });
  },

  cambiarEstado: async (id: number, estado: string) => {
    await proveedorService.obtener(id);
    if (estado === "INACTIVO") {
      const tieneDocumentos = await proveedorRepository.hasDocuments(id);
      if (tieneDocumentos) throw new Error("No se puede inactivar un proveedor con documentos asociados");
    }
    return proveedorRepository.update(id, { estado });
  },

  reconciliarBalance: async (id: number) => {
    await proveedorService.obtener(id);
    return proveedorRepository.recalcularBalance(id);
  },
};
