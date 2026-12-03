# Copilot Instructions — Hospital Registry Backend

- **Stack obligatorio**: Node.js CommonJS, Express 4, Prisma ORM v6 (`@prisma/client@6`), PostgreSQL (Neon), Zod, `bcrypt` y `jsonwebtoken`.
- **Conexión DB dual (`src/config/db.js`)**:
  - Usa siempre `getPrisma()`, `connectDb()` y `closeDb()` desde `src/config/db.js`.
  - Si `DATABASE_URL` apunta a `neon.tech`, usa `@prisma/adapter-neon` (`PrismaNeon`) + `@neondatabase/serverless` + `ws` sobre puerto **443** (no uses TCP 5432 ni `prisma db push` contra Neon en redes con 5432 bloqueado; usa `prisma migrate diff` + `@neondatabase/serverless`).
  - Si `DATABASE_URL` apunta a `localhost` o `127.0.0.1`, usa `PrismaClient` estándar.
- **Rutas y API**: todos los endpoints se montan bajo `/api/v1` (`/api/v1/health`, `/api/v1/auth/*`, `/api/v1/profile`, `/api/v1/patients`, `/api/v1/encounters`, `/api/v1/roles`, `/api/v1/staff/users`, etc.).
- **Validación y errores**: valida entradas con Zod (`validateRequest`), convierte fechas string con `new Date(...)` antes de enviarlas a Prisma y usa `AppError`; `src/middlewares/errorHandler.js` mapea `P2002` (409), `P2025` (404) y `P2003` (409).
- **Seguridad y RBAC**: protege rutas con `authenticate` (JWT Bearer) y `requireRole(...)` desde `src/middlewares/roleMiddleware.js` (`Administrator` en `POST /roles`, `POST /staff/users`, `POST /encounters/:id/audit`; `Administrator`/`Physician` en `POST /encounters/:id/death-record`).
- **Prohibiciones**:
  - NO uses Sequelize ni MySQL (`src/models/` es legacy inactivo).
  - NO modifiques `tests/`, `docs/` ni `src/config/swagger.js`.
  - NO expongas secretos (`.env`, `DATABASE_URL`, tokens) en logs, reportes ni commits.
