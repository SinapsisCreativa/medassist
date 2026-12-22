# MedAssist — adaptación a Vercel

Versión basada en `SinapsisCreativa/medassist`, rama original `main`.
**Preparada para una prueba con datos ficticios.** No es una certificación de seguridad ni una autorización para procesar información médica real.

## Qué cambia

- Next.js y Prisma conservan su arquitectura y diseño; las tablas pasan a PostgreSQL.
- Se incluye una migración PostgreSQL inicial (base vacía).
- El llamado a pacientes se registra en una transacción, y la pantalla de espera consulta la API cada cuatro segundos. Ya no depende de Caddy ni del servicio Socket.IO.
- La pantalla de espera requiere inicio de sesión. En una TV/remoto, iniciar sesión primero y luego abrir `/?view=waiting-room`.
- Los correos mantienen la plantilla existente; sólo se envían si se configuró SMTP. No existe un fallback a credenciales de prueba.
- Se quitan contraseñas por defecto, el endpoint web de carga de usuarios de ejemplo se desactiva y se añaden verificaciones de sesión y rol a las API.
- Las fuentes Geist se incluyen localmente (licencia OFL incluida). Se reactivó la comprobación de TypeScript que estaba deshabilitada y se agregó el hook móvil que faltaba.

## Opción A: usar este proyecto como una nueva copia (recomendada si no tenés acceso de escritura al original)

Descomprimí el ZIP en una carpeta propia; no lo mezcles con datos clínicos. Esta copia no contiene el archivo SQLite original ni un directorio .git. Podés crear un nuevo repositorio privado y subir la carpeta, excluyendo los archivos ignorados por .gitignore.

## Opción B: incorporar los cambios en el repositorio original

En PowerShell, con Git y Python instalados:

```powershell
git clone https://github.com/SinapsisCreativa/medassist.git
cd medassist
# Descomprimir el ZIP en OTRA carpeta, no encima de esta.
python "C:\ruta\medassist-vercel\aplicar_en_repo.py" .
git status
git diff --cached --stat
git commit -m "Adaptar MedAssist a Vercel y PostgreSQL"
git push -u origin vercel
```

El script verifica la revisión de cada archivo afectado, exige un árbol de trabajo limpio y crea la rama local `vercel` sin modificar `main`. Prepara los archivos para commit, pero NO hace commit ni push. Requiere permiso de escritura para ejecutar el último paso. Retira `db/custom.db` del índice de la nueva rama, conservando el archivo local. Si cambió alguno de los archivos desde la revisión analizada, se detiene antes de tocar nada.

## Crear la base de datos y el usuario inicial

1. Crear una base PostgreSQL **nueva y vacía** en Neon (https://neon.tech/) u otro servicio de PostgreSQL.
2. Obtener la conexión pooled para la aplicación y la conexión directa para migraciones. Ambas deben apuntar a la misma base y utilizar TLS.
3. En la raíz del proyecto:

```powershell
npm install -g bun
bun install --frozen-lockfile
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
notepad .env
```

Completar `DATABASE_URL` (pooled), `DIRECT_URL` (directa), `NEXTAUTH_SECRET` (valor aleatorio generado), `ADMIN_EMAIL` y `ADMIN_PASSWORD` (contraseña única, mínimo 12 caracteres y máximo 72 bytes). Dejar `NEXTAUTH_URL=http://localhost:3000` para las pruebas locales. No compartir ni subir `.env`.

```powershell
npm run db:deploy
npm run db:bootstrap
npm run build
npm run start
```

Abrir http://localhost:3000 e iniciar sesión con el administrador elegido. El bootstrap se niega a actuar si la base ya contiene usuarios. Eliminar `ADMIN_PASSWORD` de `.env` después de crear el administrador. Crear los demás usuarios desde el panel. La aplicación NO incorpora los datos del SQLite histórico: una migración de datos existentes requiere un proceso aparte y una revisión de privacidad.

## Publicar en Vercel

Método recomendado para probar: desplegar únicamente la copia adaptada en un nuevo repositorio privado o en un proyecto que esté configurado para usar la rama `vercel` (no desplegar el `main` sin corregir).

- En https://vercel.com/new, importar el repositorio que contiene esta versión.
- Framework: **Next.js**. Root Directory: `.`.
- Node.js: **22.x**.
- Install Command: automático (Bun, por `bun.lock`), o `bun install --frozen-lockfile`.
- Build Command: automático (`npm run build` o `bun run build`).
- Output Directory: predeterminado.
- Añadir en Settings → Environment Variables: `DATABASE_URL`, `DIRECT_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL` con la URL HTTPS final del proyecto (por ejemplo, https://nombre-del-proyecto.vercel.app). Los valores secretos son variables de servidor, jamás prefijo NEXT_PUBLIC.
- Aplicar la migración y crear el primer usuario antes de probar el login. No usar las mismas credenciales de la base de desarrollo para producción.
- Para enviar recordatorios, configurar `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM_NAME`, `SMTP_FROM_EMAIL` en Vercel con credenciales **nuevas**. Si SMTP no está configurado, los envíos fallan de forma explícita. Comprobar un envío de prueba a una dirección que controlás.
- Hacer deploy. Si todavía no hay URL definitiva, configurar NEXTAUTH_URL cuando se conozca y volver a desplegar.

El plan Hobby de Vercel no debe asumirse apto para una clínica o actividad comercial; verificar el plan y los requisitos aplicables antes de usar datos reales.

## Verificación realizada

- Instalación reproducible con Bun y el lockfile original.
- Prisma 6.19.2: validación del esquema y generación del cliente.
- Compilación Next.js 16.1.3 y verificación completa de TypeScript: correctas.
- Migración inicial aplicada sobre PGlite (PostgreSQL en memoria para pruebas).
- Prueba HTTP sobre el build local: login administrador/médico, rechazo contraseña incorrecta, API privada 401, rechazo de acceso de médico a usuarios 403, aislamiento de turnos por médico, registro del llamado, estado CALLED persistido, lectura de sala de espera e inserción de historia clínica.
- No se ejecutó un despliegue real en Vercel ni una conexión a Neon, y no se probó envío de correo en vivo. PGlite es un motor de prueba, no sustituye una prueba en el proveedor final. El navegador visual no fue comprobado.
- La interfaz tenía una ruta de carga de logo (/api/upload/logo) referenciada pero ausente en el repositorio original; no se agregó esa funcionalidad en esta adaptación.

## Seguridad antes de usar datos reales

El repositorio original es público y contenía credenciales SMTP, contraseñas fijas, una clave de firma de sesión por defecto y un archivo SQLite. **Revocá cuanto antes las credenciales SMTP expuestas, rotá los secretos y contraseñas, y revisá si el archivo histórico contenía datos reales.** Eliminar archivos de una rama no borra el historial ni las copias públicas existentes. No vuelvas a desplegar el código original tal como está.

Los controles de rol incluidos son una mejora inicial, no una auditoría completa. Para producción, faltan validaciones de permisos de cada operación y paciente, seguridad contra abuso, protección de logs, respaldos probados, políticas de acceso y privacidad, actualización de dependencias y verificación de requisitos legales y contractuales. Mantener el entorno de prueba restringido y con datos ficticios.

Referencias técnicas oficiales:
- https://www.prisma.io/docs/orm/v6/prisma-client/deployment/deploy-database-changes-with-prisma-migrate
- https://www.prisma.io/docs/orm/v6/prisma-schema/overview/data-sources
- https://vercel.com/docs


## Vercel build and first administrator

The Vercel project build command is `bun run build`. When `DIRECT_URL` is present, the build applies committed Prisma migrations before generating the client and building Next.js. To provision the first administrator, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` as temporary sensitive environment variables for the deployment, then remove them after the build completes. The bootstrap script is idempotent for the configured admin and refuses to add an administrator if unrelated users already exist.


The bootstrap may be repeated safely for the same ADMIN_EMAIL; it reactivates the administrator and rotates the password to the supplied ADMIN_PASSWORD. Clear both temporary variables after the successful build.
