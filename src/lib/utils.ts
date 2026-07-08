import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 2,
  }).format(num);
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("es-DO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDateInput(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().split("T")[0];
}

/**
 * Valida un RNC dominicano usando el algoritmo oficial de la DGII.
 * Traducido del algoritmo C# oficial; se corrige el bug de comparación
 * int.Equals(string) del original — la condición final usa parseInt().
 *
 * Reglas:
 *   1. Exactamente 9 dígitos (sin guiones ni espacios).
 *   2. El primer dígito debe ser 1, 4 ó 5.
 *   3. Pesos: [7, 9, 8, 6, 5, 4, 3, 2] aplicados a los primeros 8 dígitos.
 *   4. Dígito verificador (9°):
 *      - Si total % 11 es 0 ó 1 → verificador debe ser 1.
 *      - En otro caso           → verificador debe ser 11 − (total % 11).
 */
export function validarRNC(rnc: string): boolean {
  const limpio = rnc.replace(/-/g, "").replace(/ /g, "");
  if (limpio.length !== 9) return false;
  if (!"145".includes(limpio[0])) return false;

  const pesos = [7, 9, 8, 6, 5, 4, 3, 2];
  let total = 0;
  for (let i = 0; i < 8; i++) {
    total += parseInt(limpio[i]) * pesos[i];
  }

  const residuo = total % 11;
  const digitoVerificador = parseInt(limpio[8]);

  if (residuo === 0 || residuo === 1) return digitoVerificador === 1;
  return 11 - residuo === digitoVerificador;
}
