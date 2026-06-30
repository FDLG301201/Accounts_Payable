import { conceptoRepository } from "@/server/repositories/concepto.repository";
import { conceptoSchema } from "@/types/schemas";

export const conceptoService = {
  listar: (includeInactive = false) => conceptoRepository.findAll(includeInactive),

  obtener: async (id: number) => {
    const concepto = await conceptoRepository.findById(id);
    if (!concepto) throw new Error("Concepto no encontrado");
    return concepto;
  },

  crear: async (input: unknown) => {
    const data = conceptoSchema.parse(input);
    return conceptoRepository.create({ descripcion: data.descripcion });
  },

  actualizar: async (id: number, input: unknown) => {
    await conceptoService.obtener(id);
    const data = conceptoSchema.parse(input);
    return conceptoRepository.update(id, { descripcion: data.descripcion });
  },

  cambiarEstado: async (id: number, estado: string) => {
    await conceptoService.obtener(id);
    if (estado === "INACTIVO") {
      const tieneDocumentos = await conceptoRepository.hasDocuments(id);
      if (tieneDocumentos) throw new Error("No se puede inactivar un concepto con documentos asociados");
    }
    return conceptoRepository.update(id, { estado });
  },
};
