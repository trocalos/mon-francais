# Mon Français

PWA mobile-first para práctica B2.1. La versión actual funciona localmente y sin servicios de pago.

## Incluye

- Sesiones de práctica escritas, orales o mixtas.
- Tarjetas con intervalo básico de repetición.
- Reconocimiento de voz `fr-FR` si el navegador lo soporta.
- Evaluación oral honesta: compara la transcripción con la frase objetivo; no pretende medir acento con precisión clínica.
- Importación local de TXT, MD, CSV, PDF y DOCX como registro de soportes.
- Caché offline e instalación como PWA.

## Backend Supabase

Proyecto exclusivo: `mon-francais` (`maocnroahlhxutkjcnzc`). Se han creado `user_materials`, `vocabulary_items` y `study_attempts`, con RLS por `auth.uid()`, además del bucket privado `user-materials`. El cliente todavía no incluye autenticación ni la clave pública porque falta decidir el flujo de acceso y el dominio de despliegue. No se ha usado CRM ni ningún servicio de pago.

## Pendiente

- Conectar el cliente a Supabase Auth y sincronizar tarjetas, intentos y archivos.
- Extracción real de texto de PDF/DOCX (la importación actual conserva el fichero y su nombre, sin procesarlo).
- Motor de corrección lingüística más rico y métricas fonéticas avanzadas; se mantendrá una indicación explícita de incertidumbre.

