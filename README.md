# PASC CAPS CLUB

**Comprar tiene recompensas.** Programa oficial de fidelización de PASC CAPS: clientes, compras, puntos, cinco niveles, recompensas con canje validado, promociones semanales y panel administrativo con estadísticas.

---

## 1. Arquitectura

| Capa | Tecnología | Por qué |
|---|---|---|
| Aplicación web | **Next.js 16** (App Router, Server Components, Server Actions) | Una sola app para la web pública, la cuenta del cliente y el panel admin. Toda la lógica corre en el servidor. |
| Base de datos | **PostgreSQL** (Neon, Supabase o cualquier Postgres 14+) | Real, persistente, transaccional. |
| Acceso a datos | `pg` con SQL explícito y transacciones | Control total sobre bloqueos y consistencia de puntos. |
| Autenticación | Sesiones propias guardadas en la base (cookie `httpOnly`, token aleatorio con hash SHA-256), contraseñas con **bcrypt** | Se pueden revocar sesiones al instante (desactivar cuenta, cambiar contraseña). |
| Estilos | Tailwind CSS 4 + sistema visual propio (negro/carbón, blanco, rojo) | Identidad PASC CAPS. |
| PWA | `manifest`, íconos con el emblema, service worker con página sin conexión | Se instala en el celular. |
| QR | `qrcode` (generación) y `html5-qrcode` (escaneo con cámara) | Tarjeta digital y búsqueda rápida en tienda. |

### Roles
- **owner (propietario):** todo, incluida la configuración, el logo, los administradores y los respaldos.
- **admin:** operación diaria (clientes, compras, puntos, canjes, niveles, recompensas, promociones, estadísticas).
- **customer (cliente):** solo consulta su cuenta, canjea recompensas con sus puntos y edita su correo.

### Seguridad de los puntos
- **Ninguna acción del cliente suma puntos.** Las únicas acciones de cliente son: canjear (descuenta), marcar avisos como leídos y editar su correo.
- Cada página y cada acción del servidor verifica la sesión y el rol (`requireAdmin`, `requireCustomer`). El `proxy` solo hace un filtro rápido; la validación real está en el servidor.
- **Libro de puntos inmutable** (`point_movements`): un *trigger* de base de datos impide editar o borrar movimientos. Las correcciones son movimientos nuevos que quedan enlazados al original.
- Todas las operaciones de puntos pasan por una sola función (`applyMovement`) dentro de una transacción con `SELECT … FOR UPDATE`: dos operaciones simultáneas no se pisan y el saldo nunca puede quedar negativo (además hay un `CHECK` en la base).
- **Anti‑duplicados en compras:** clave de idempotencia por formulario (doble clic o reenvío no duplica) + número de ticket único entre compras válidas.
- Cada movimiento guarda quién lo hizo; los cambios de configuración, niveles, recompensas, promociones y clientes quedan en la **bitácora administrativa**.
- Inicio de sesión con límite de intentos (6 fallos cada 15 min por usuario), cabeceras de seguridad, validación de imágenes por firma real del archivo.

### Reglas de negocio
- **Puntos por compra** = `piso(importe ÷ pesos_por_punto)`. Inicial: $100 MXN = 1 punto (configurable).
- **Nivel** = según los **puntos históricos ganados** (canjear no baja de nivel; anular una compra o una corrección sí). Los requisitos se editan en *Niveles* y todos los clientes se reclasifican al instante.
- **Canje:** el cliente elige una recompensa → el servidor verifica vigencia, inventario, nivel y saldo → descuenta puntos y genera un código `RC-XXXX-XXXX` (con QR). Solo un administrador puede validarlo (entregado) o cancelarlo (devuelve puntos e inventario).
- **Promociones:** se muestran solo si están activas, dentro de fechas (hora de México) y si el nivel del cliente alcanza el nivel dirigido. Las vencidas se ocultan solas.
- **Notificaciones** dentro de la app: puntos recibidos, subida de nivel (con animación), cerca de una recompensa (% configurable), recompensa disponible, canje generado/entregado/cancelado.

### Estructura
```
db/schema.sql            Esquema completo (idempotente)
scripts/                 db:setup, db:backup, db:restore
src/lib/loyalty.ts       Núcleo: puntos, compras, canjes, niveles, notificaciones
src/lib/auth.ts          Sesiones, contraseñas, roles
src/app/actions/         Acciones del servidor (admin, cliente, auth)
src/app/admin/…          Panel administrativo
src/app/app/…            Cuenta del cliente
src/app/(auth)/…         Login, registro, cambio de contraseña, instalación
```

---

## 2. Publicar en internet (Vercel + Neon, plan gratuito)

No necesitas instalar nada: las tablas se crean solas la primera vez que arranca la app.

1. **Base de datos:** entra a [neon.tech](https://neon.tech) con tu GitHub → *Create project* (nombre `pasc-caps-club`, región *AWS US East*) → botón **Connect** → copia la cadena que empieza con `postgresql://…`.
2. **Vercel:** entra a [vercel.com](https://vercel.com) con tu GitHub → *Add New → Project* → importa `pasc-caps-club` → abre *Environment Variables* y agrega:
   - `DATABASE_URL` = la cadena de Neon.
   - `SETUP_KEY` = una frase secreta tuya (por ejemplo `PascCaps-Club-2026-MiClave`).
   Luego pulsa **Deploy**.
3. **Cuenta de propietario:** abre `https://tu-app.vercel.app/setup`, escribe la `SETUP_KEY`, tu nombre, correo y contraseña. Esta pantalla desaparece cuando ya existe el propietario.
4. Listo. Configura equivalencias, niveles, recompensas y promociones desde `/admin`.

> Alternativa: Supabase también funciona; usa la cadena de conexión *Session pooler* en `DATABASE_URL`.
> Opcional (desarrolladores): `npm run db:setup` crea las tablas manualmente desde la terminal.

## 3. Copias de seguridad y recuperación
- **Desde el panel:** *Configuración → Descargar respaldo completo* (JSON con todas las tablas e imágenes).
- **Desde la terminal:** `npm run db:backup` → `backups/pasc-club-AAAA-MM-DD.json`.
- **Restaurar** en una base nueva: `npm run db:setup` y luego `npm run db:restore -- backups/archivo.json`.
- Neon y Supabase guardan además historial automático (point‑in‑time restore) según el plan.
- Nada importante se borra físicamente: clientes con historial se **desactivan**, recompensas y promociones usan borrado lógico, y el historial de puntos es inmutable.

## 4. Desarrollo local
```bash
npm install
cp .env.example .env.local   # DATABASE_URL de un Postgres local
npm run db:setup
npm run dev                  # http://localhost:3000
```

## 5. Uso diario en tienda
1. El cliente muestra su QR (*Mi tarjeta*) → **Escanear QR** en el panel → se abre *Registrar compra* con el cliente.
2. Escribe el importe (y el número de ticket) → *Continuar* → revisa los puntos → *Confirmar compra*.
3. Para entregar una recompensa: escanea el QR del canje del cliente o escribe el código en *Canjes* → *Validar entrega*.
