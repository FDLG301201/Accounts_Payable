export type { ConceptoInput, ProveedorInput, DocumentoInput, UsuarioInput, LoginInput } from "./schemas";

export type RolUsuario = "ADMINISTRADOR" | "OPERADOR";
export type EstadoGeneral = "ACTIVO" | "INACTIVO";
export type TipoPersona = "FISICA" | "JURIDICA";
export type EstadoDocumento = "PENDIENTE" | "PAGADO";

export interface Concepto {
  id: number;
  descripcion: string;
  estado: EstadoGeneral;
  creadoEn: Date;
  actualizadoEn: Date;
  _count?: { documentos: number };
}

export interface Proveedor {
  id: number;
  nombre: string;
  tipoPersona: TipoPersona;
  documento: string;
  balance: number;
  estado: EstadoGeneral;
  creadoEn: Date;
  actualizadoEn: Date;
  _count?: { documentosPagar: number };
}

export interface Documento {
  id: number;
  numeroDocumento: string;
  numeroFactura: string;
  fechaDocumento: Date;
  monto: number;
  fechaRegistro: Date;
  estado: EstadoDocumento;
  proveedorId: number;
  conceptoId: number;
  proveedor?: Proveedor;
  concepto?: Concepto;
}

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: RolUsuario;
  estado: EstadoGeneral;
  creadoEn: Date;
}

export interface DashboardKPIs {
  totalPorPagar: number;
  proveedoresActivos: number;
  documentosPendientes: number;
  montoPagadoMes: number;
}

export interface ReporteItem extends Documento {
  proveedor: Proveedor;
  concepto: Concepto;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}
