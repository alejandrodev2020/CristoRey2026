# Expedientes clínicos por paciente y doctor

Cada par `PatientId`–`DoctorId` tiene una sola carpeta `PatientClinicalRecord`, protegida por un índice único en PostgreSQL. La carpeta se crea explícitamente con POST; repetir la petición devuelve la misma carpeta, incluso con peticiones concurrentes. No requiere una cita ni cambia las historias clínicas existentes.

`PatientClinicalRecordFile` admite múltiples archivos por carpeta. `ClinicalHistoryId` es opcional: cuando se envía, el backend comprueba que esa historia pertenece al paciente y al doctor de la carpeta. No se utiliza `Patient.DoctorId` para determinar quién puede acceder al expediente.

Todas las operaciones requieren Bearer JWT y un doctor activo asociado al usuario autenticado. El doctor se obtiene del token; no se acepta un `DoctorId` enviado por el cliente. Las consultas SQL y los repositorios de escritura filtran por ese doctor. Un expediente o archivo ajeno devuelve 404, igual que uno inexistente. Los pacientes y usuarios sin doctor activo reciben 403.

## Endpoints

Base: `/api/doctor/clinical-records`.

| Método | Ruta | Datos |
| --- | --- | --- |
| POST | `/` | JSON `{ "patientId": 123 }`; crea o devuelve la carpeta propia |
| GET | `/` | `patientId` opcional; `offset=0`, `limit=50` (máximo 100) |
| GET | `/{id}` | Metadatos del expediente propio |
| GET | `/patient/{patientId}/pdf` | PDF del expediente: paciente, atenciones, odontogramas, fotos y lista de documentos |
| GET | `/{id}/files` | Metadatos de archivos; `clinicalHistoryId` opcional; misma paginación |
| POST | `/{id}/files` | `multipart/form-data`: `file` y `clinicalHistoryId` opcional |
| GET | `/{id}/files/{fileId}/download` | Documentos: descarga autorizada como adjunto. Imágenes en Cloudinary: redirige a su URL |
| DELETE | `/{id}/files/{fileId}` | Elimina el archivo; devuelve 204 |

Cada POST de archivos agrega un archivo nuevo. Repetirlo permite guardar tantos archivos como se necesiten. El límite es **20 MiB por archivo**. La subida y los listados devuelven `url` con la dirección de la imagen en Cloudinary; es `null` en los archivos guardados en la base, que se obtienen con `/download`. Nunca incluyen contenido binario. Las respuestas de estos endpoints usan `Cache-Control: no-store`; las descargas incluyen `X-Content-Type-Options: nosniff`.

## PDF del expediente

Solo incluye lo registrado por el doctor autenticado; si no tiene atenciones ni expediente con el paciente, responde 404. Las fotos se piden a Cloudinary ya reducidas (o se leen de la base) y se incluyen las 100 más recientes; si hay más, el PDF lo indica. Una foto que no se pueda leer aparece como "Foto no disponible". Las fechas salen en hora de Bolivia. `ReportPdfFonts` incluye la fuente Roboto en el ensamblado y se aplica a todos los PDF del backend, porque la imagen Alpine no trae fuentes.

## Almacenamiento y configuración

Las imágenes JPEG, PNG, GIF, BMP, TIFF y WebP se detectan por su firma binaria y se suben a `{Folder}/doctor-{doctorId}/paciente-{patientId}/{aleatorio}`. En PostgreSQL se guardan la URL (`sUrl`) y el identificador (`sCloudinaryPublicId`), no la imagen. Si faltan las credenciales de Cloudinary, la imagen se guarda en `sData`.

**Privacidad:** la URL es pública y no vence. Las carpetas usan IDs, nunca nombres. El nombre del archivo no se puede adivinar, pero quien tenga el enlace puede ver la imagen sin iniciar sesión.

Los PDF y otros archivos clínicos, incluidos archivos DICOM, se guardan en `sData` de tipo `bytea`. Los PDF se reconocen por su firma; los otros documentos se descargan como `application/octet-stream`. Un archivo declarado como imagen cuya firma no sea de un formato admitido se rechaza.

Configurar mediante secretos o variables de entorno del backend:

```text
Cloudinary__CloudName=<cloud-name>
Cloudinary__ApiKey=<api-key>
Cloudinary__ApiSecret=<api-secret>
Cloudinary__Folder=CRISTOREY2026
```

También se admiten las claves `Cloudinary:CloudName`, `Cloudinary:ApiKey`, `Cloudinary:ApiSecret` y `Cloudinary:Folder` en la configuración habitual. `Folder` usa `CRISTOREY2026` como valor predeterminado. Se usa HTTPS salvo que `Cloudinary:Secure` sea `false`.

Si falla el guardado de metadatos después de subir una imagen, se intenta eliminarla de Cloudinary. Si falla la eliminación remota, se conserva la fila para permitir un reintento. PostgreSQL comprueba que cada fila tenga contenido en exactamente uno de los dos proveedores.

## Migración y validación

Migraciones: `20261227042533_AddPatientClinicalRecords` y `AddClinicalRecordFileUrl`, que reemplaza `sCloudinaryFormat` por `sUrl`. La primera agrega las dos tablas, claves foráneas, el índice único y la restricción de almacenamiento; no cambia tablas ni datos anteriores. Están generadas y **no aplicadas**.

Para aplicarlas en el entorno de destino con la conexión configurada:

```powershell
dotnet ef database update --project Backend/Data.Command --startup-project Backend/Api
```

Validación desde la raíz del repositorio:

```powershell
dotnet build Backend/Api.sln
dotnet test Backend/Tests/ClinicalRecords.Tests/ClinicalRecords.Tests.csproj
```

Las pruebas cubren autorización del doctor, aislamiento entre doctores, asociación de historias del mismo paciente y doctor, archivos sin cita, almacenamiento de imágenes/documentos, compensación de subidas fallidas y reintentos de eliminación. Se usa EF InMemory para los repositorios de escritura y se genera SQL con el proveedor Npgsql para verificar el modelo y la migración. Las consultas Dapper y las transferencias reales a Cloudinary requieren validación de integración en un entorno con PostgreSQL y Cloudinary configurados.
