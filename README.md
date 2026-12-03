# Hospital Registry API

Backend modular en Node.js/Express + Sequelize para el registro hospitalario.

Incluye modelos y asociaciones para las 13 tablas del modelo:

`roles`, `users`, `doctors`, `patients`, `medical_records`, `encounters`,
`hospital_areas`, `beds`, `bed_assignments`, `clinical_pathologies`,
`encounter_diagnoses`, `medical_evolutions` y `death_records`.

## Estructura

```text
hospital-backend/
├── src/
│   ├── config/
│   │   ├── db.js                  # Sequelize + conexión MySQL
│   │   ├── env.js                 # Variables de entorno
│   │   ├── mailer.js              # Nodemailer (SMTP / jsonTransport)
│   │   └── swagger.js             # OpenAPI + swagger-jsdoc
│   ├── middlewares/
│   │   ├── authMiddleware.js      # JWT y req.auth
│   │   ├── roleMiddleware.js      # Autorización por rol
│   │   ├── validateRequest.js     # Validación zod de body/query/params
│   │   └── errorHandler.js        # Errores HTTP centralizados
│   ├── models/
│   │   ├── index.js               # Inicialización y asociaciones
│   │   ├── Role.js
│   │   ├── User.js
│   │   ├── Doctor.js
│   │   ├── Patient.js
│   │   ├── MedicalRecord.js
│   │   ├── Encounter.js
│   │   ├── HospitalArea.js
│   │   ├── Bed.js
│   │   ├── BedAssignment.js
│   │   ├── ClinicalPathology.js
│   │   ├── EncounterDiagnosis.js
│   │   ├── MedicalEvolution.js
│   │   └── DeathRecord.js
│   ├── modules/
│   │   ├── auth/                  # login, registro, forgot-password
│   │   ├── profile/               # /profile, /profile_update
│   │   ├── patients/              # pacientes, historias y patologías
│   │   ├── clinical/              # atenciones, diagnósticos, evoluciones, defunciones
│   │   ├── facilities/            # áreas, camas y asignaciones
│   │   └── staff/                 # roles, usuarios y médicos
│   ├── schemas/
│   │   └── responseSchemas.js     # Contratos zod de respuestas
│   ├── utils/
│   │   ├── passwordGenerator.js
│   │   ├── hash.js
│   │   ├── jwt.js
│   │   ├── serializers.js
│   │   ├── AppError.js
│   │   ├── asyncHandler.js
│   │   └── logger.js
│   └── app.js
├── tests/
│   ├── setup.js
│   ├── helpers/inMemoryModels.js
│   └── integration/
│       ├── auth.test.js
│       ├── profile.test.js
│       └── hospital.test.js
├── docs/
│   └── openapi.json               # OpenAPI generado (alternativa a /api-docs.json)
├── sql/
│   ├── schema.sql                 # Tablas, enums, FKs e índices
│   └── seed.sql                   # Datos demo opcionales
├── .env.example
├── package.json
└── server.js
```

`src/models/` conserva alias de compatibilidad (`Usuario.js`, `Paciente.js`,
`RecordMedico.js`, `PatologiaMedica.js`, `EvolucionMedica.js`) que reexportan los
modelos canónicos del nuevo esquema. Así se mantiene la estructura solicitada sin
duplicar definiciones ni cambiar las tablas reales.

## Instalación y ejecución

```powershell
npm install
Copy-Item .env.example .env
# edita DB_*, JWT_SECRET y SMTP_*

mysql -u root -p hospital_registry < sql/schema.sql
# opcional: datos demo (usuarios, médico, pacientes, camas y una atención)
mysql -u root -p hospital_registry < sql/seed.sql

npm run dev
```

Usuarios demo del seed, todos con contraseña `Password123!`:

| Email | Rol |
| --- | --- |
| `admin@hospital.com` | `Administrator` |
| `doctor@hospital.com` | `Physician` |
| `stats@hospital.com` | `Statistics_Dept` |

- API: `http://localhost:3000/api`
- Swagger UI: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/api-docs.json`
- Health: `GET /api/health`

En producción son obligatorios `JWT_SECRET`, `DB_NAME` y las credenciales SMTP.
Usa `MAIL_TRANSPORT=test` para evitar envíos reales. `DEFAULT_ROLE_NAME` debe ser
uno de los roles sembrados: `Administrator`, `Physician` o `Statistics_Dept`.

## Endpoints principales

| Método | Ruta | Descripción | Auth |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Registro con rol por defecto | No |
| POST | `/api/auth/login` | Login, devuelve JWT | No |
| POST | `/api/auth/forgot-password` | Genera clave temporal y la envía por correo | No |
| GET | `/api/profile` | Perfil exacto: `id`, `email`, `nombre`, `apellido`, `rol` | JWT |
| PUT | `/api/profile_update` | Actualiza el perfil propio | JWT |
| PATCH | `/api/profile_update` | Actualización parcial | JWT |
| GET/POST | `/api/patients` | Lista / crea pacientes | JWT |
| GET | `/api/patients/:id` | Obtiene un paciente | JWT |
| GET/POST | `/api/medical-records` | Historias médicas (1:1 con paciente) | JWT |
| GET/POST | `/api/clinical-pathologies` | Catálogo de patologías clínicas | JWT |
| GET/POST | `/api/encounters` | Atenciones con filtros por estado/tipo | JWT |
| GET/PATCH | `/api/encounters/:id` | Obtiene / cierra una atención | JWT |
| POST | `/api/encounters/:id/audit` | Audita una atención cerrada | JWT |
| GET/POST | `/api/encounters/:id/diagnoses` | Diagnósticos de la atención | JWT |
| GET/POST | `/api/encounters/:id/evolutions` | Evoluciones médicas | JWT |
| GET/POST | `/api/encounters/:id/death-record` | Registro de defunción | JWT |
| GET/POST | `/api/hospital-areas` | Áreas hospitalarias | JWT |
| GET/POST | `/api/beds` | Camas | JWT |
| PATCH | `/api/beds/:id` | Estado/observación de una cama | JWT |
| GET/POST | `/api/bed-assignments` | Asignaciones de camas | JWT |
| PATCH | `/api/bed-assignments/:id/release` | Libera una cama | JWT |
| GET/POST | `/api/roles` | Roles del sistema | JWT |
| GET/POST | `/api/staff/users` | Usuarios sin `password_hash` | JWT |
| GET/POST | `/api/doctors` | Médicos (1:1 con usuario) | JWT |

## Recuperación de contraseña

`POST /api/auth/forgot-password` recibe `{ "email": "..." }`.

- Email inválido: `400 VALIDATION_ERROR`.
- Email no registrado: `404 EMAIL_NOT_FOUND` con mensaje claro.
- Email registrado: genera una clave de 16 caracteres con `crypto`, la hashea con
  `bcrypt`, actualiza `users.password_hash` y envía el correo con `nodemailer`.
  Si el envío falla, restaura el hash anterior.
- El login con la nueva contraseña funciona de inmediato.

> Nota: revelar si un correo existe permite enumeración de usuarios. Se mantiene
> así porque fue un requisito explícito; en un entorno público conviene devolver
> un mensaje genérico.

## Perfil

`GET /api/profile` devuelve exactamente:

```json
{
  "id": 1,
  "email": "usuario@hospital.com",
  "nombre": "Ana",
  "apellido": "Torres",
  "rol": "Administrator"
}
```

`nombre`, `apellido` y `rol` se serializan desde `users.first_name`,
`users.last_name` y `roles.name`; el contrato público no cambia.

`PUT/PATCH /api/profile_update` acepta `first_name`, `middle_name`, `last_name`,
`second_last_name`, `email` y `password` (también los alias `nombre` y `apellido`).
El esquema zod es `strict`: `rol`, `role_id`, `id`, `active` u otros campos privados
producen `400 VALIDATION_ERROR`.

## Pruebas

```powershell
npm test
```

Las pruebas usan Jest + Supertest y modelos en memoria, por lo que **no necesitan
MySQL ni SMTP**. Cubren más de 20 endpoints, incluyendo:

- `POST /api/auth/register`, login (éxito y error) y forgot-password completo.
- `GET/PUT/PATCH /api/profile` y rechazo de cambios de rol.
- Pacientes, historias médicas y patologías.
- Atenciones, cierre, auditoría, diagnósticos, evoluciones y defunciones.
- Áreas, camas, asignaciones y liberación.
- Roles, usuarios del personal y médicos.
- Health y documentación Swagger.

Cada respuesta se valida con un esquema zod de `src/schemas/responseSchemas.js`.

## Modelo de datos

El esquema de referencia está en `sql/schema.sql`. Incluye los enums:

- `admission_origin`: `emergency`, `consultation`
- `care_type`: `hospitalization`, `outpatient_consultation`
- `encounter_status`: `open`, `closed`, `audited`
- `discharge_status`: `medical_discharge`, `deceased`, `transfer`, `requested_discharge`
- `patient_gender`: `female`, `male`, `other`
- `bed_status`: `available`, `occupied`, `maintenance`, `disinfection`
- `diagnosis_type`: `admission`, `principal`, `secondary`, `discharge`

Los modelos Sequelize declaran las mismas columnas y `src/models/index.js` define
las asociaciones 1:1, 1:N y la autorreferencia de `encounters.previous_encounter_id`.
