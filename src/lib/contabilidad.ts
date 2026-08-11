/**
 * Cliente del Web Service de Contabilidad (sistema central).
 *
 * Nuestro sistema (CxP) actúa como AUXILIAR: cada operación que afecta el
 * balance de un proveedor genera su asiento contable correspondiente en el
 * sistema central mediante POST /api/entradas.
 *
 * El WS recibe UNA sola línea por asiento y él genera internamente las dos
 * líneas contables (débito y crédito).
 */

const BASE_URL = process.env.CONTABILIDAD_WS_URL ?? "https://sistema-contabilidad.onrender.com";

/** Identificador de nuestro sistema auxiliar en el WS central (CxP = 4). */
export const AUXILIAR_CXP = Number(process.env.CONTABILIDAD_AUXILIAR_ID ?? 4);

/**
 * Cuentas del catálogo central utilizadas por CxP.
 * Consultables en GET /api/cuentas.
 */
export const CUENTAS = {
  /** 101 — Caja General (activo) */
  CAJA_GENERAL: Number(process.env.CONTABILIDAD_CUENTA_CAJA ?? 1),
  /** 201 — Cuentas por Pagar (pasivo) */
  CUENTAS_POR_PAGAR: Number(process.env.CONTABILIDAD_CUENTA_CXP ?? 2),
} as const;

/** El servidor gratuito duerme; la primera petición puede tardar ~50s. */
const TIMEOUT_MS = Number(process.env.CONTABILIDAD_TIMEOUT_MS ?? 75_000);

export interface AsientoRequest {
  cuentaDebitoId: number;
  cuentaCreditoId: number;
  descripcion: string;
  monto: number;
}

export interface AsientoResponse {
  numeroAsiento: number;
  fecha: string;
  descripcion: string;
  auxiliar: string;
  cuentaDebito: string;
  cuentaCredito: string;
  monto: number;
  estado: string;
  mensaje: string;
}

export interface Cuenta {
  id: number;
  codigo: string;
  nombre: string;
  permiteTransacciones: boolean;
  estado: string;
}

export interface Auxiliar {
  id: number;
  nombre: string;
  descripcion: string;
  estado: string;
}

/** Error tipado para distinguir fallos de contabilidad del resto. */
export class ContabilidadError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "ContabilidadError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(BASE_URL + path, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch (e: any) {
    clearTimeout(timer);
    if (e?.name === "AbortError") {
      throw new ContabilidadError(
        `El servicio de contabilidad no respondió en ${TIMEOUT_MS / 1000}s. ` +
          `El servidor gratuito puede estar reactivándose — intente nuevamente.`
      );
    }
    throw new ContabilidadError(
      `No se pudo conectar con el servicio de contabilidad: ${e?.message ?? "error de red"}`
    );
  }
  clearTimeout(timer);

  const texto = await res.text();
  let cuerpo: any = null;
  try {
    cuerpo = texto ? JSON.parse(texto) : null;
  } catch {
    /* respuesta no-JSON */
  }

  if (!res.ok) {
    // El WS devuelve { status, errores: string[] } en los 400.
    const detalle: string = Array.isArray(cuerpo?.errores)
      ? cuerpo.errores.join("; ")
      : cuerpo?.mensaje ?? cuerpo?.message ?? (texto.slice(0, 200) || `HTTP ${res.status}`);
    throw new ContabilidadError(`Contabilidad rechazó la operación: ${detalle}`, res.status);
  }

  return cuerpo as T;
}

/**
 * Registra un asiento contable en el sistema central.
 * @throws {ContabilidadError} si el WS no responde o rechaza el asiento.
 */
export async function crearAsiento(asiento: AsientoRequest): Promise<AsientoResponse> {
  if (!(asiento.monto > 0)) {
    throw new ContabilidadError("El monto del asiento debe ser mayor que cero");
  }

  return request<AsientoResponse>("/api/entradas", {
    method: "POST",
    body: JSON.stringify({
      auxiliarId: AUXILIAR_CXP,
      cuentaDebitoId: asiento.cuentaDebitoId,
      cuentaCreditoId: asiento.cuentaCreditoId,
      // El WS puede limitar la longitud; recortamos por seguridad.
      descripcion: asiento.descripcion.slice(0, 200),
      monto: Number(asiento.monto),
    }),
  });
}

/**
 * Una LÍNEA contable tal como la devuelve GET /api/entradas.
 * Cada asiento produce dos líneas que comparten el mismo `numeroAsiento`:
 * una con `debito > 0` y otra con `credito > 0`.
 */
export interface EntradaContable {
  id: number;
  numeroAsiento: number | null;
  fecha: string;
  descripcion: string;
  cuenta: string;
  auxiliar: string;
  debito: number;
  credito: number;
  estado: string;
}

/** Un ASIENTO ya reconstruido a partir de sus dos líneas. */
export interface Asiento {
  numeroAsiento: number | null;
  fecha: string;
  descripcion: string;
  auxiliar: string;
  cuentaDebito: string;
  cuentaCredito: string;
  monto: number;
  estado: string;
  cuadrado: boolean;
}

/**
 * Líneas contables de un auxiliar. El WS filtra del lado del servidor con
 * `?auxiliarId=N`, así que solo viajan por la red las líneas que nos importan.
 * Por defecto consulta únicamente las de CxP.
 */
export const listarEntradas = (auxiliarId: number = AUXILIAR_CXP) =>
  request<EntradaContable[]>(`/api/entradas?auxiliarId=${auxiliarId}`);

/**
 * Reconstruye los asientos de nuestro auxiliar (CxP) agrupando sus líneas
 * por `numeroAsiento`: cada asiento tiene una línea de débito y una de crédito.
 */
export async function listarAsientos(): Promise<Asiento[]> {
  const lineas = await listarEntradas();

  const grupos = new Map<string, EntradaContable[]>();
  for (const linea of lineas) {
    // Las líneas sin numeroAsiento se agrupan por su propio id.
    const clave = linea.numeroAsiento != null ? `A${linea.numeroAsiento}` : `L${linea.id}`;
    const actual = grupos.get(clave);
    if (actual) actual.push(linea);
    else grupos.set(clave, [linea]);
  }

  const asientos: Asiento[] = [];
  for (const lineasDelAsiento of Array.from(grupos.values())) {
    const debito = lineasDelAsiento.find((l) => Number(l.debito) > 0);
    const credito = lineasDelAsiento.find((l) => Number(l.credito) > 0);
    const ref = debito ?? credito ?? lineasDelAsiento[0];

    const totalDebito = lineasDelAsiento.reduce((s, l) => s + Number(l.debito), 0);
    const totalCredito = lineasDelAsiento.reduce((s, l) => s + Number(l.credito), 0);

    asientos.push({
      numeroAsiento: ref.numeroAsiento,
      fecha: ref.fecha,
      descripcion: ref.descripcion,
      auxiliar: ref.auxiliar,
      cuentaDebito: debito?.cuenta ?? "—",
      cuentaCredito: credito?.cuenta ?? "—",
      monto: totalDebito || totalCredito,
      estado: ref.estado,
      // Partida doble: el asiento cuadra si débitos == créditos.
      cuadrado: totalDebito === totalCredito && totalDebito > 0,
    });
  }

  // Más recientes primero.
  return asientos.sort((a, b) => (b.numeroAsiento ?? 0) - (a.numeroAsiento ?? 0));
}

/** Catálogo de cuentas contables disponibles. */
export const listarCuentas = () => request<Cuenta[]>("/api/cuentas");

/** Catálogo de sistemas auxiliares. */
export const listarAuxiliares = () => request<Auxiliar[]>("/api/auxiliares");

/**
 * Despierta el servidor ANTES de abrir la transacción de base de datos.
 *
 * Sin esto, el cold start de ~50s ocurriría con la transacción SQL Server
 * abierta, manteniendo bloqueos sobre las filas durante todo ese tiempo.
 * Se ignora el error: si el ping falla, el POST real reportará el problema.
 */
export async function despertarServicio(): Promise<void> {
  try {
    await listarAuxiliares();
  } catch {
    /* silencioso a propósito */
  }
}
