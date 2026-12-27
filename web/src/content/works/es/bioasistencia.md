---
title: BioAsistencia
year: 2026
role: App Flutter · reconocimiento facial · backend en Supabase · CI
tags: [Flutter, MobileFaceNet, TFLite, ML Kit, Supabase, GitHub Actions]
---

**BioAsistencia** es un sistema de control de asistencia con reconocimiento facial para la UNEFA: una captura del rostro registra la hora de entrada y salida, con un código QR rotativo como segunda opción. Es una aplicación Flutter con Supabase detrás, creada como proyecto de la asignatura Arquitectura del Software en la UNEFA (7.º semestre, mención Desarrollo de Software).

## Qué hace

- **Reconocimiento facial en el dispositivo** — MobileFaceNet sobre TFLite corre mediante `tflite_flutter`, así que la comparación ocurre en el teléfono sin una API facial en la nube.
- **Verificación de vida por parpadeo** — las señales faciales de ML Kit confirman que la persona frente a la cámara está presente, no es una foto.
- **Token QR rotativo** — una Supabase Edge Function (`qr-token`) emite códigos QR con tiempo limitado como vía alternativa de asistencia.
- **Cola sin conexión** — los registros de asistencia tomados sin conexión se sincronizan cuando el dispositivo vuelve a estar en línea.
- **Reportes de asistencia** — la asistencia de cada sesión se puede revisar desde la aplicación.
- **CI en cada push** — GitHub Actions ejecuta `flutter analyze` y `flutter test`; la suite llegó a 82 pruebas con CI en verde en `main`.

## Stack

| Capa | Elección |
| --- | --- |
| App | Flutter |
| Modelo facial | MobileFaceNet, `tflite_flutter` |
| Verificación de vida | Google ML Kit face detection (parpadeo) |
| Backend | Supabase — Postgres, Auth, Edge Functions |
| CI | GitHub Actions |

## Notas

- El desarrollo vive en el repositorio privado `codethug-tech/Assist-ncia.` mientras la app está en desarrollo activo.
- `assets/models/mobilefacenet.tflite` no se guarda en git y debe estar en la copia local para ejecutar la captura facial.
