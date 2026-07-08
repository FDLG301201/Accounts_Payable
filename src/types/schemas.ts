import { z } from "zod";
import { validarRNC } from "@/lib/utils";

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
});

const cedula = z
  .string()
  .length(11, "La cédula debe tener exactamente 11 dígitos")
  .regex(/^\d{11}$/, "La cédula solo debe contener dígitos");

const rnc = z
  .string()
  .length(9, "El RNC debe tener exactamente 9 dígitos")
  .regex(/^\d{9}$/, "El RNC solo debe contener dígitos")
  .refine(validarRNC, "RNC inválido — dígito verificador incorrecto o primer dígito no permitido (debe iniciar con 1, 4 ó 5)");

export const conceptoSchema = z.object({
  descripcion: z.string().min(3, "La descripción debe tener al menos 3 caracteres").max(200),
  estado: z.enum(["ACTIVO", "INACTIVO"]).optional(),
});

export const proveedorSchema = z
  .object({
    nombre: z.string().min(3, "El nombre debe tener al menos 3 caracteres").max(200),
    tipoPersona: z.enum(["FISICA", "JURIDICA"], {
      required_error: "Seleccione el tipo de persona",
    }),
    documento: z.string().min(1, "El documento es requerido"),
    estado: z.enum(["ACTIVO", "INACTIVO"]).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.tipoPersona === "FISICA") {
      const result = cedula.safeParse(data.documento);
      if (!result.success) {
        ctx.addIssue({
          path: ["documento"],
          code: z.ZodIssueCode.custom,
          message: result.error.errors[0]?.message ?? "Cédula inválida",
        });
      }
    } else if (data.tipoPersona === "JURIDICA") {
      const result = rnc.safeParse(data.documento);
      if (!result.success) {
        ctx.addIssue({
          path: ["documento"],
          code: z.ZodIssueCode.custom,
          message: result.error.errors[0]?.message ?? "RNC inválido",
        });
      }
    }
  });

export const documentoSchema = z.object({
  numeroDocumento: z.string().min(1, "El número de documento es requerido").max(50),
  numeroFactura: z.string().min(1, "El número de factura es requerido").max(50),
  fechaDocumento: z.string().min(1, "La fecha del documento es requerida"),
  monto: z.coerce
    .number({ invalid_type_error: "El monto debe ser un número" })
    .positive("El monto debe ser mayor a 0"),
  proveedorId: z.coerce.number({ invalid_type_error: "Seleccione un proveedor" }).positive(),
  conceptoId: z.coerce.number({ invalid_type_error: "Seleccione un concepto" }).positive(),
});

export const usuarioSchema = z
  .object({
    nombre: z.string().min(3, "El nombre debe tener al menos 3 caracteres").max(150),
    email: z.string().email("Email inválido").max(200),
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").optional().or(z.literal("")),
    rol: z.enum(["ADMINISTRADOR", "OPERADOR"]),
    estado: z.enum(["ACTIVO", "INACTIVO"]).optional(),
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type ConceptoInput = z.infer<typeof conceptoSchema>;
export type ProveedorInput = z.infer<typeof proveedorSchema>;
export type DocumentoInput = z.infer<typeof documentoSchema>;
export type UsuarioInput = z.infer<typeof usuarioSchema>;
