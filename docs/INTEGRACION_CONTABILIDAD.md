# Integración con el Sistema de Contabilidad

**Sistema Auxiliar de Cuentas por Pagar (C×P)**
Universidad APEC — Asignatura ISO815 — Proyecto Final

---

## 1. Resumen ejecutivo

El sistema de Cuentas por Pagar opera como **sistema auxiliar** frente a un servicio web de contabilidad centralizado. Toda operación que modifica el balance de un proveedor genera automáticamente su **asiento contable de partida doble** en el sistema central.

La integración cubre los tres endpoints del servicio:

| Propósito | Endpoint |
|---|---|
| Registrar asientos | `POST /api/entradas` |
| Consultar asientos generados | `GET /api/entradas?auxiliarId=4` |
| Catálogo de cuentas | `GET /api/cuentas` |
| Catálogo de auxiliares | `GET /api/auxiliares` |

**Base URL:** `https://sistema-contabilidad.onrender.com`
**Identificador de nuestro auxiliar:** `auxiliarId = 4` (C×P)

---

## 2. Catálogos del sistema central

Datos obtenidos en vivo desde los endpoints de consulta.

### 2.1 Cuentas contables (`GET /api/cuentas`)

| id | Código | Nombre | Permite transacciones | Estado |
|---|---|---|---|---|
| **1** | **101** | **Caja General** | Sí | ACTIVO |
| **2** | **201** | **Cuentas por Pagar** | Sí | ACTIVO |
| 3 | 301 | Capital Social | Sí | ACTIVO |
| 4 | 501 | Gasto de Nómina | Sí | ACTIVO |
| 5 | 202 | Nómina por Pagar | Sí | ACTIVO |
| 6 | 102 | Depreciación Acumulada | Sí | ACTIVO |
| 7 | 502 | Gasto Depreciación | Sí | ACTIVO |

> Las cuentas **1** y **2** en negrita son las únicas que utiliza C×P.

### 2.2 Sistemas auxiliares (`GET /api/auxiliares`)

| id | Nombre | Descripción |
|---|---|---|
| 1 | Facturación | Sistema Auxiliar de Facturación |
| 2 | Nóminas | Sistema Auxiliar de Nóminas |
| 3 | CxC | Sistema Auxiliar de Cuentas por Cobrar |
| **4** | **CxP** | **Sistema Auxiliar de Cuentas por Pagar** ← *nuestro sistema* |
| 5 | Otros Auxiliares | Otros Sistemas Auxiliares no clasificados |

---

## 3. Reglas de asiento contable

El servicio recibe **una sola línea** por petición y genera internamente las **dos líneas contables** (débito y crédito) que conforman el asiento.

### 3.1 Mapeo de eventos

| Evento en C×P | Cuenta Débito | Cuenta Crédito | Efecto contable |
|---|---|---|---|
| **Registrar documento** | `1` — 101 Caja General | `2` — 201 Cuentas por Pagar | Nace la obligación: el pasivo aumenta |
| **Marcar como pagado** | `2` — 201 Cuentas por Pagar | `1` — 101 Caja General | Se salda la deuda: sale el efectivo |
| **Revertir pago** | `1` — 101 Caja General | `2` — 201 Cuentas por Pagar | Contra-asiento que anula el pago |

### 3.2 Justificación del diseño

El asiento de **pago** es el caso canónico de un sistema de cuentas por pagar: se debita el pasivo (`201`) para extinguirlo y se acredita el efectivo (`101`) porque el dinero sale de caja.

El asiento de **registro** es el inverso exacto. En contabilidad estricta el débito correspondería a una cuenta de gasto según el concepto del documento (alquiler, mercancía, servicios). Sin embargo, el catálogo compartido de la evaluación se definió deliberadamente con **dos cuentas —una de débito y una de crédito—** para mantener la simplicidad del ejercicio. El sistema respeta esa decisión y usa `101 Caja General` como contrapartida.

> **Extensibilidad:** las cuentas no están escritas en el código. Se leen de variables de entorno (`CONTABILIDAD_CUENTA_CAJA`, `CONTABILIDAD_CUENTA_CXP`), por lo que cambiar a un esquema con cuentas de gasto por concepto no requiere recompilar.

### 3.3 Cuerpo de la petición

```json
{
  "auxiliarId": 4,
  "cuentaDebitoId": 2,
  "cuentaCreditoId": 1,
  "descripcion": "Pago CxP DOC-2024-008 - Constructora Quisqueya SA",
  "monto": 75000.00
}
```

La descripción se construye dinámicamente e incluye número de documento, proveedor y —en el registro— el concepto de pago, para que el asiento sea rastreable desde contabilidad hacia C×P.

### 3.4 Respuestas del servicio

**Éxito — HTTP 201:**

```json
{
  "numeroAsiento": 12,
  "fecha": "2026-08-11",
  "descripcion": "PRUEBA INTEGRACION CxP UNAPEC - ignorar",
  "auxiliar": "CxP",
  "cuentaDebito": "Cuentas por Pagar",
  "cuentaCredito": "Caja General",
  "monto": 1,
  "estado": "ACTIVO",
  "mensaje": "Asiento contable registrado correctamente"
}
```

**Error de validación — HTTP 400:**

```json
{
  "timestamp": "2026-08-11T16:47:26.549718977",
  "status": 400,
  "errores": ["monto: El monto debe ser mayor que cero"]
}
```

El cliente extrae el arreglo `errores` y lo presenta al usuario en español, sin exponer detalles técnicos.

---

## 4. Arquitectura de la integración (MVC)

| Capa | Archivo | Responsabilidad |
|---|---|---|
| **Model** | `prisma/schema.prisma` | Columnas `asientoRegistroId` y `asientoPagoId` en `documentos` |
| **Model** | `src/lib/contabilidad.ts` | Cliente HTTP del servicio externo, tipos y reglas de agrupación |
| **Controller** | `src/server/services/documento.service.ts` | Orquesta transacción de BD + llamada al asiento |
| **Controller** | `src/app/api/contabilidad/route.ts` | Diagnóstico de conexión y catálogos |
| **Controller** | `src/app/api/contabilidad/entradas/route.ts` | Consulta de asientos generados |
| **View** | `src/app/(dashboard)/contabilidad/page.tsx` | Página del módulo |
| **View** | `src/components/contabilidad/asientos-view.tsx` | Tabla de asientos, resumen y estados |

El servicio de dominio **nunca** habla HTTP directamente: invoca `crearAsiento()` del cliente, igual que invoca los repositorios para la base de datos. La separación de capas se mantiene intacta.

---

## 5. Atomicidad: el asiento bloquea la operación

### 5.1 Decisión

Se optó por que **un fallo contable impida la operación en C×P**, en lugar de registrarla y reintentar después. El fundamento es de integridad: no puede existir un movimiento de balance sin su respaldo contable.

### 5.2 Implementación

La llamada `POST /api/entradas` ocurre **dentro** de la transacción interactiva de Prisma:

```
BEGIN TRANSACTION
  ├── INSERT documento
  ├── UPDATE proveedor.balance
  ├── POST /api/entradas ──── falla ──► throw
  └── UPDATE documento.asientoRegistroId
COMMIT                              └──► ROLLBACK automático
```

Si el servicio rechaza el asiento o no responde:

1. El cliente lanza una excepción `ContabilidadError`.
2. Prisma revierte la transacción completa.
3. El documento **no** se crea y el balance del proveedor **no** cambia.
4. El usuario recibe el mensaje exacto devuelto por contabilidad.

Aplica de forma idéntica a los tres métodos: `crear()`, `marcarPagado()` y `revertirAPendiente()`.

### 5.3 Manejo del *cold start*

El servidor de contabilidad está en un plan gratuito y tarda **~50 segundos** en despertar tras un periodo de inactividad.

Ejecutar esa espera dentro de la transacción mantendría **bloqueos abiertos en SQL Server** sobre las filas del proveedor durante casi un minuto, degradando la concurrencia de todo el sistema.

**Solución implementada:** la función `despertarServicio()` hace un `GET /api/auxiliares` **antes** de abrir la transacción. El arranque en frío se absorbe fuera del ámbito transaccional; cuando la transacción se abre, el servicio ya está caliente y el `POST` responde en milisegundos.

```
despertarServicio()   ← el cold start ocurre aquí (sin bloqueos de BD)
      ↓
BEGIN TRANSACTION     ← ahora el servicio responde rápido
      ...
COMMIT
```

El error del ping se ignora deliberadamente: si el servicio está realmente caído, el `POST` real reportará el problema con el mensaje correcto.

---

## 6. Trazabilidad

La tabla `documentos` incorpora dos columnas nuevas:

| Columna | Tipo | Contenido |
|---|---|---|
| `asientoRegistroId` | `INT NULL` | `numeroAsiento` del asiento de registro |
| `asientoPagoId` | `INT NULL` | `numeroAsiento` del asiento de pago |

En el listado de documentos, la columna **Asiento** muestra:

- `R #12` — asiento de registro (gris)
- `P #13` — asiento de pago (verde)

Esto permite auditar cualquier documento contra el libro contable central sin salir de la aplicación.

---

## 7. Módulo "Asientos Contables"

Pantalla `/contabilidad`, accesible desde el menú lateral.

### 7.1 Filtrado en el servidor

La consulta usa `GET /api/entradas?auxiliarId=4`. El filtrado ocurre **en el servicio central**, no en el cliente: las líneas de Facturación, Nóminas y C×C nunca se transfieren por la red.

### 7.2 Reconstrucción de asientos

El endpoint devuelve **líneas contables**, no asientos. Cada asiento produce dos líneas que comparten el mismo `numeroAsiento`:

```
id=12  numeroAsiento=12  Cuentas por Pagar   débito 1   crédito 0
id=13  numeroAsiento=12  Caja General        débito 0   crédito 1
```

La función `listarAsientos()` agrupa por `numeroAsiento` y reconstruye cada asiento identificando la línea con `débito > 0` y la línea con `crédito > 0`.

### 7.3 Verificación de partida doble

Para cada asiento se comparan la suma de débitos contra la suma de créditos. El resultado se muestra por asiento (**OK** / **Rev.**) y agregado en la tarjeta de resumen (*Cuadrada* / *N descuadrados*).

### 7.4 Métricas mostradas

- Cantidad de asientos generados por C×P
- Monto total registrado
- Estado de la partida doble

---

## 8. Configuración

Todo es parametrizable desde `.env`, sin tocar código:

```env
CONTABILIDAD_WS_URL="https://sistema-contabilidad.onrender.com"
CONTABILIDAD_AUXILIAR_ID="4"    # CxP
CONTABILIDAD_CUENTA_CAJA="1"    # 101 Caja General
CONTABILIDAD_CUENTA_CXP="2"     # 201 Cuentas por Pagar
CONTABILIDAD_TIMEOUT_MS="75000"
```

---

## 9. Archivos del proyecto

### Creados

| Archivo | Descripción |
|---|---|
| `src/lib/contabilidad.ts` | Cliente del servicio, tipos, agrupación de asientos |
| `src/app/api/contabilidad/route.ts` | Diagnóstico de conexión y catálogos |
| `src/app/api/contabilidad/entradas/route.ts` | Consulta de asientos de C×P |
| `src/components/contabilidad/asientos-view.tsx` | Vista de asientos |
| `src/app/(dashboard)/contabilidad/page.tsx` | Página del módulo |
| `docs/INTEGRACION_CONTABILIDAD.md` | Este documento |

### Modificados

| Archivo | Cambio |
|---|---|
| `prisma/schema.prisma` | Columnas `asientoRegistroId`, `asientoPagoId` |
| `src/server/services/documento.service.ts` | Asientos en `crear`, `marcarPagado`, `revertirAPendiente` |
| `src/components/documentos/documentos-table.tsx` | Columna **Asiento** |
| `src/components/layout/sidebar.tsx` | Enlace al módulo |
| `.env` / `.env.example` | Variables de contabilidad |
| `README.md` | Sección de integración |

---

## 10. Evidencia de pruebas

### 10.1 Conectividad de catálogos

```
GET /api/cuentas      → HTTP 200 · 7 cuentas
GET /api/auxiliares   → HTTP 200 · 5 auxiliares · CxP = id 4
```

### 10.2 Creación de asiento

```
POST /api/entradas
  { auxiliarId: 4, cuentaDebitoId: 2, cuentaCreditoId: 1, monto: 1.00 }
→ HTTP 201 · numeroAsiento: 12
  "Asiento contable registrado correctamente"
```

### 10.3 Validación de errores

```
POST /api/entradas  con monto negativo
→ HTTP 400 · errores: ["monto: El monto debe ser mayor que cero"]
```

### 10.4 Filtrado por auxiliar

```
GET /api/entradas                → 13 líneas (Facturación, Nóminas, CxP)
GET /api/entradas?auxiliarId=4   →  4 líneas (solo CxP)
```

### 10.5 Reconstrucción de asientos

```
4 líneas de CxP  →  2 asientos reconstruidos

#12 · CUADRA · DÉB Cuentas por Pagar → CRÉ Caja General · 1.00
#10 · CUADRA · DÉB Caja General → CRÉ Capital Social · 1500.00
```

> El asiento **#10** proviene del `curl` de ejemplo ejecutado manualmente durante las pruebas; el **#12** es la verificación de la integración. Ninguno corresponde a un documento real del sistema.

### 10.6 Compilación

```
npx tsc --noEmit   → sin errores
npm run build      → build de producción exitoso (23 rutas)
npx prisma db push → esquema sincronizado con SQL Server
```

---

## 11. Preguntas frecuentes de defensa

**¿Por qué el asiento se envía dentro de la transacción?**
Para garantizar que no exista un movimiento de balance sin respaldo contable. Si el asiento falla, la operación completa se revierte.

**¿Qué pasa si el servicio de contabilidad está caído?**
La operación se rechaza con el mensaje de error correspondiente. El documento no se registra y el balance no cambia. Es una decisión deliberada de integridad sobre disponibilidad.

**¿Por qué se debita Caja General al registrar un documento?**
Porque el catálogo de la evaluación se definió con dos cuentas para simplificar. En un entorno real se debitaría una cuenta de gasto según el concepto; el sistema ya soporta ese cambio mediante variables de entorno.

**¿Cómo se evita que el *cold start* bloquee la base de datos?**
Con un *ping* de calentamiento previo a abrir la transacción, de modo que la espera de ~50 s ocurra sin bloqueos de SQL Server.

**¿Por qué se reagrupan las líneas en el cliente?**
Porque `GET /api/entradas` devuelve el libro a nivel de línea (dos por asiento). Reagrupar por `numeroAsiento` permite presentar el asiento completo y verificar la partida doble.

**¿Dónde se ve la relación entre un documento y su asiento?**
En la columna **Asiento** del listado de documentos (`R #n` / `P #n`), y en la tabla `documentos` mediante `asientoRegistroId` y `asientoPagoId`.
