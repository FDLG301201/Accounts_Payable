# Sistema de Cuentas por Pagar (C×P)

**Proyecto Final — Asignatura ISO815**  
**Universidad APEC (UNAPEC)**

Sistema web de gestión de cuentas por pagar con control de proveedores, documentos y balances, desarrollado con Next.js 14 y Microsoft SQL Server.

---

## Justificación Tecnológica (Open Source + Propietaria)

El proyecto cumple el requisito de **combinar tecnología open source con tecnología propietaria**:

| Tecnología | Tipo | Justificación |
|---|---|---|
| **Next.js 14** (App Router) | Open Source (MIT) | Framework React full-stack con SSR, API Routes y Server Components. Elegido por rendimiento, patrones modernos y amplia comunidad. |
| **TypeScript** | Open Source | Tipado estático que previene errores en tiempo de compilación. |
| **Tailwind CSS** | Open Source (MIT) | CSS utilitario que acelera el desarrollo de UI sin sacrificar customización. |
| **Prisma ORM** | Open Source (Apache 2.0) | ORM type-safe que abstrae el acceso a SQL Server y genera migraciones automáticas. |
| **Auth.js (NextAuth v5)** | Open Source (ISC) | Autenticación segura con sesiones JWT y soporte multi-proveedor. |
| **Zod** | Open Source (MIT) | Validación de esquemas con inferencia de tipos TypeScript. |
| **ExcelJS** | Open Source (MIT) | Generación de reportes Excel con formato profesional. |
| **Microsoft SQL Server 2022** | **Propietario** (Microsoft) | Motor de base de datos empresarial con soporte ACID completo, transacciones distribuidas y alto rendimiento para entornos financieros. Justificado en contextos corporativos por su confiabilidad, herramientas de administración (SSMS), licenciamiento empresarial y cumplimiento de auditorías financieras. |

**Conclusión:** Next.js (open source) actúa como capa de presentación y lógica de negocio, mientras que SQL Server (propietario) garantiza la integridad y persistencia de los datos financieros. Esta combinación es estándar en entornos corporativos dominicanos donde SQL Server ya está licenciado en la infraestructura.

---

## Arquitectura MVC

El patrón MVC se implementa de forma explícita en la estructura de carpetas:

| Capa | Carpeta | Rol |
|---|---|---|
| **Model** | `prisma/schema.prisma` | Definición de entidades y relaciones en la base de datos |
| **Model** | `src/server/repositories/` | Acceso a datos — única capa que toca Prisma directamente |
| **Model** | `src/types/` | Tipos de dominio e interfaces TypeScript |
| **Controller** | `src/server/services/` | Lógica de negocio, reglas, validaciones y transacciones |
| **Controller** | `src/app/api/**/route.ts` | Endpoints REST — reciben requests, invocan servicios, devuelven responses |
| **View** | `src/app/(dashboard)/**/page.tsx` | Páginas del dashboard (Server Components) |
| **View** | `src/components/` | Componentes React reutilizables (Client Components) |

```
Request HTTP → route.ts (Controller) → service (Controller/lógica) → repository (Model/datos) → DB
                                                                                                ↓
Browser ← page.tsx (View) ← componente React (View) ←────────────────────────────────── respuesta
```

### Por qué este diseño es defendible

- Los **repositorios** encapsulan todo el acceso a datos: si cambiamos de ORM o de BD, solo cambia esa capa.
- Los **servicios** contienen las reglas de negocio (balance del proveedor, validaciones de documentos) independientemente del transporte HTTP.
- Los **route handlers** son delgados: validan sesión, llaman un servicio y devuelven JSON. Sin lógica de negocio.
- Las **páginas** son Server Components que leen directamente del servicio (sin fetch extra) y pasan datos serializados a los Client Components.

---

## Nota de Diseño: Concepto en el Documento

Las diapositivas del profesor mencionan un módulo de "Gestión de Conceptos" pero no especifican que el concepto aparezca en el documento. **Decisión de diseño implementada:** cada `Documento` referencia un `Concepto` mediante FK, lo que:

1. Le da sentido de negocio al módulo de conceptos (no quedaría huérfano).
2. Permite filtrar reportes por tipo de gasto.
3. Es práctica estándar en sistemas contables (las facturas siempre se clasifican por cuenta/concepto).

---

## Requisitos Previos

- [Node.js](https://nodejs.org/) v18+ y npm v9+
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado y en ejecución
- Git (opcional)

---

## Levantar el Proyecto de Cero

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

```bash
cp .env.example .env
# El .env ya tiene valores por defecto para desarrollo local con Docker
```

### 3. Levantar SQL Server en Docker

```bash
docker compose up -d
```

Espere ~30 segundos para que SQL Server esté listo. Puede verificar con:

```bash
docker logs cxp_sqlserver 2>&1 | tail -5
```

### 4. Crear las tablas en la base de datos

```bash
npm run db:push
```

> Esto empuja el schema de Prisma directamente a la BD (sin migraciones). Para producción use `npm run db:migrate`.

### 5. Cargar los datos de prueba (seed)

```bash
npm run db:seed
```

### 6. Iniciar el servidor de desarrollo

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) en el navegador.

---

## Credenciales Demo

| Rol | Email | Contraseña |
|---|---|---|
| **Administrador** | `admin@cxp.com` | `Admin123!` |
| **Operador** | `operador@cxp.com` | `Oper123!` |

---

## Scripts Disponibles

| Script | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo (localhost:3000) |
| `npm run build` | Compilar para producción |
| `npm run start` | Iniciar servidor de producción |
| `npm run db:push` | Sincronizar schema con la BD (sin migraciones) |
| `npm run db:migrate` | Crear y aplicar migración de BD |
| `npm run db:seed` | Cargar datos de prueba |
| `npm run db:reset` | Resetear BD y recargar seed |
| `npm run db:studio` | Abrir Prisma Studio (GUI de BD) |

---

## Módulos del Sistema

### 1. Login / Control de Acceso
- Autenticación con email y contraseña (bcrypt).
- Sesiones JWT con Auth.js.
- Middleware protege todas las rutas; `/usuarios` solo para ADMINISTRADOR.
- Dos roles: **ADMINISTRADOR** (acceso total) y **OPERADOR** (sin gestión de usuarios).

### 2. Dashboard
- Tarjetas KPI: total por pagar (RD$), proveedores activos, documentos pendientes, monto pagado este mes.
- Accesos rápidos a los módulos principales.

### 3. Gestión de Conceptos
- CRUD completo con búsqueda en tiempo real.
- Activar/inactivar (baja lógica).
- No permite inactivar conceptos con documentos asociados.

### 4. Gestión de Proveedores
- CRUD con validación de Cédula (11 dígitos) o RNC (9 dígitos) según tipo de persona.
- Balance actualizado en tiempo real.
- Filtro por nombre y documento.
- No permite inactivar proveedores con documentos.

### 5. Documentos por Pagar
- Registro de facturas con selección de proveedor y concepto.
- Al registrar: el balance del proveedor **aumenta** (transacción atómica).
- Al marcar como "Pagado": el balance **disminuye** (transacción atómica).
- Filtros por estado (Pendiente/Pagado) y búsqueda por número.
- Totales calculados en tiempo real según filtros.

### 6. Consultas y Reportes
- Filtros combinados: proveedor, concepto, estado, rango de fechas.
- Resumen de totales (total, pendiente, pagado, cantidad).
- Balances por proveedor (proveedores con deuda > 0).
- **Exportación a Excel** (.xlsx) con formato profesional y totales.

### 7. Asientos Contables
- Consulta en vivo de los asientos generados por CxP en el sistema de contabilidad central.
- Filtrado en el servidor por `auxiliarId=4`; reagrupa las líneas en asientos y verifica la partida doble.

### 8. Gestión de Usuarios (solo Administrador)
- CRUD de usuarios con rol y estado.
- No permite inactivar el último administrador activo.
- La **reversión de un pago** está restringida al rol ADMINISTRADOR (validado en cliente y servidor).

---

## Reglas de Negocio Implementadas

1. **Balance transaccional:** registrar documento → `balance += monto`; pagar documento → `balance -= monto`. Ambas operaciones en una transacción SQL.
2. **Validación de documento dominicano:** Cédula = 11 dígitos (Física), RNC = 9 dígitos (Jurídica). Validada con Zod tanto en cliente como en servidor.
3. **Baja lógica:** proveedores y conceptos no se eliminan, se inactivan. La BD conserva el historial.
4. **Integridad referencial:** no se puede inactivar un proveedor o concepto con documentos asociados.
5. **Proveedores/conceptos activos:** no se pueden registrar documentos para registros inactivos.
6. **Moneda:** RD$ (pesos dominicanos). Fechas en formato DD/MM/YYYY.

---

## Integración con el Sistema de Contabilidad

> 📄 **Documento detallado:** [`docs/INTEGRACION_CONTABILIDAD.md`](docs/INTEGRACION_CONTABILIDAD.md) — catálogos, evidencia de pruebas y preguntas de defensa.

Este sistema opera como **auxiliar de Cuentas por Pagar (`auxiliarId = 4`)** frente al WS de contabilidad central. Cada operación que altera el balance de un proveedor genera automáticamente su asiento contable.

### Endpoints consumidos

| Método | Endpoint | Uso |
|---|---|---|
| `POST` | `/api/entradas` | Registrar el asiento contable |
| `GET` | `/api/entradas?auxiliarId=4` | Consultar **solo** los asientos de CxP (módulo *Asientos Contables*) |
| `GET` | `/api/cuentas` | Catálogo de cuentas (obtener los `cuentaId`) |
| `GET` | `/api/auxiliares` | Catálogo de auxiliares (obtener el `auxiliarId`) |

Base: `https://sistema-contabilidad.onrender.com` (configurable en `.env`).

### Asientos que genera CxP

Se usan únicamente las dos cuentas relevantes del catálogo central:

| Evento en CxP | Débito | Crédito | Efecto |
|---|---|---|---|
| **Registrar documento** | `101` Caja General (id 1) | `201` Cuentas por Pagar (id 2) | Nace la obligación — el pasivo aumenta |
| **Marcar como pagado** | `201` Cuentas por Pagar (id 2) | `101` Caja General (id 1) | Se salda la deuda — sale el efectivo |
| **Revertir pago** | `101` Caja General (id 1) | `201` Cuentas por Pagar (id 2) | Contra-asiento que anula el pago |

El WS recibe **una sola línea** por asiento y genera internamente las dos líneas contables.

### Atomicidad: el asiento bloquea la operación

El `POST /api/entradas` se ejecuta **dentro de la transacción de base de datos**. Si el WS de contabilidad rechaza el asiento o no responde:

1. Se lanza una excepción.
2. La transacción hace **rollback completo**.
3. El documento **no** se registra/paga y el balance del proveedor **no** cambia.
4. El usuario recibe el mensaje de error exacto que devolvió contabilidad.

Esto garantiza que **nunca exista un movimiento en CxP sin su asiento contable correspondiente**.

> **Cold start:** el servidor de contabilidad es gratuito y tarda ~50 s en despertar tras inactividad. Para no mantener bloqueos de SQL Server durante ese tiempo, el sistema hace un *ping* de calentamiento (`despertarServicio()`) **antes** de abrir la transacción. La primera operación del día puede tardar; las siguientes son inmediatas.

### Trazabilidad

La tabla `documentos` almacena `asientoRegistroId` y `asientoPagoId` con el `numeroAsiento` devuelto por el WS. La columna **Asiento** del listado los muestra como `R #12` (registro) y `P #13` (pago).

### Módulo "Asientos Contables"

La pantalla `/contabilidad` consulta `GET /api/entradas?auxiliarId=4` y muestra los asientos generados por este sistema:

- El **filtrado ocurre en el servicio central**, no en el cliente: solo viajan por la red las líneas de CxP. Los asientos de Facturación, Nóminas y CxC nunca se descargan.
- El WS devuelve **líneas** contables (dos por asiento, compartiendo `numeroAsiento`); el sistema las **reagrupa** en asientos con su cuenta de débito, cuenta de crédito y monto.
- Verificación de **partida doble**: marca cada asiento como cuadrado (`débitos = créditos`) y totaliza cuántos están descuadrados.

### Verificar la conexión

Con sesión iniciada, visite:

```
http://localhost:3000/api/contabilidad
```

Devuelve el estado de la conexión, los catálogos completos y la configuración de cuentas en uso.

### Configuración (`.env`)

```env
CONTABILIDAD_WS_URL="https://sistema-contabilidad.onrender.com"
CONTABILIDAD_AUXILIAR_ID="4"    # CxP
CONTABILIDAD_CUENTA_CAJA="1"    # 101 Caja General
CONTABILIDAD_CUENTA_CXP="2"     # 201 Cuentas por Pagar
CONTABILIDAD_TIMEOUT_MS="75000"
```

Cambiar de cuentas o de servidor **no requiere tocar código**.

---

## Estructura del Proyecto

```
AccountsPayable/
├── docker-compose.yml          # SQL Server en Docker
├── prisma/
│   ├── schema.prisma           # Modelo de datos (MODEL)
│   └── seed.ts                 # Datos de prueba
├── src/
│   ├── app/
│   │   ├── (auth)/login/       # Página de login (VIEW)
│   │   ├── (dashboard)/        # Páginas del dashboard (VIEW)
│   │   │   ├── dashboard/
│   │   │   ├── conceptos/
│   │   │   ├── proveedores/
│   │   │   ├── documentos/
│   │   │   ├── reportes/
│   │   │   ├── contabilidad/   # Consulta de asientos contables
│   │   │   └── usuarios/
│   │   └── api/                # Route handlers REST (CONTROLLER)
│   │       ├── conceptos/
│   │       ├── proveedores/
│   │       ├── documentos/
│   │       ├── usuarios/
│   │       ├── dashboard/
│   │       ├── contabilidad/   # Diagnóstico + consulta de asientos
│   │       └── reportes/
│   ├── components/             # Componentes React (VIEW)
│   │   ├── ui/                 # shadcn/ui base components
│   │   ├── layout/             # Sidebar y Topbar
│   │   ├── conceptos/
│   │   ├── proveedores/
│   │   ├── documentos/
│   │   ├── reportes/
│   │   ├── contabilidad/       # Vista de asientos contables
│   │   └── usuarios/
│   ├── lib/
│   │   ├── auth.ts             # Configuración Auth.js
│   │   ├── contabilidad.ts     # Cliente del WS de Contabilidad central
│   │   ├── prisma.ts           # Cliente Prisma singleton
│   │   └── utils.ts            # Utilidades (formatCurrency, formatDate, validarRNC)
│   ├── middleware.ts            # Protección de rutas (CONTROLLER)
│   ├── server/
│   │   ├── repositories/       # Acceso a datos (MODEL)
│   │   └── services/           # Lógica de negocio (CONTROLLER)
│   └── types/                  # Tipos de dominio y schemas Zod (MODEL)
```
