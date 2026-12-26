---
title: BioAsistencia
year: 2026
role: Flutter app · face recognition · Supabase backend · CI
tags: [Flutter, MobileFaceNet, TFLite, ML Kit, Supabase, GitHub Actions]
---

**BioAsistencia** is a facial-recognition attendance system for UNEFA: a face capture logs entry and exit times, with a rotating QR code as a second option. It is a Flutter app with Supabase behind it, built as the Arquitectura del Software project at UNEFA (7th semester, Red S3 — Ruta Desarrollo de Software).

## What it does

- **On-device face recognition** — MobileFaceNet on TFLite runs through `tflite_flutter`, so matching happens on the device without a cloud face API.
- **Blink liveness check** — ML Kit face signals confirm the person in front of the camera is live, not a photo.
- **Rotating QR token** — a Supabase Edge Function (`qr-token`) issues time-limited QR codes as an alternative attendance path.
- **Offline queue** — attendance events recorded without a connection sync once the device is back online.
- **Attendance reports** — session attendance can be reviewed from inside the app.
- **CI on every push** — GitHub Actions runs `flutter analyze` and `flutter test`; the suite reached 82 tests with CI green on `main`.

## Stack

| Layer | Choice |
| --- | --- |
| App | Flutter |
| Face model | MobileFaceNet, `tflite_flutter` |
| Liveness | Google ML Kit face detection (blink) |
| Backend | Supabase — Postgres, Auth, Edge Functions |
| CI | GitHub Actions |

## Notes

- Development lives in the private repository `codethug-tech/Assist-ncia.` while the app is in active development.
- `assets/models/mobilefacenet.tflite` is kept out of git and must be present in the local checkout to run face capture.
