# CLAUDE.md — Agente SOAT WhatsApp · Asesoría en Seguros Tocancipá

Brief de proyecto para Claude Code. Léelo completo antes de tocar código.

## Qué es esto

Agente conversacional de IA sobre **WhatsApp Cloud API** que automatiza el
seguimiento y la renovación del SOAT para la base de clientes de Asesoría en
Seguros Tocancipá. Reemplaza el trabajo manual de recordar vencimientos y
contestar consultas, conectado al CRM de seguros (Supabase).

## Stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Supabase** (Postgres) — base de clientes e historial de conversaciones
- **WhatsApp Cloud API** (Meta, acceso directo, sin BSP)
- **API de Claude** (`@anthropic-ai/sdk`) — modelo `claude-haiku-4-5-20251001`
- Despliegue en **Vercel** (incluye Vercel Cron para los recordatorios)

## Arquitectura / flujo

```
[Cron diario 8am] lee Supabase → clientes con SOAT por vencer ≤30 días
        │
        ▼
sendTemplate("recordatorio_soat") ──► llega al cliente por WhatsApp
        │
        ▼
Cliente responde ──► abre ventana de 24h
        │
        ▼
POST /api/whatsapp (webhook) ──► agent.ts:
        │   1. identifica cliente por teléfono (soat_clientes)
        │   2. recupera historial (wa_mensajes)
        │   3. arma contexto + llama a Claude Haiku
        │   4. responde con sendText() y guarda el turno
        ▼
Conversa hasta agendar/cerrar la renovación
```

## Schema real (soat_clientes en seguro-crm)

- `nombre`, `telefono`, `placa`, `fecha_vencimiento`, `anio_mes`
- `fase`: pendiente | en_gestion | interesado | compro | no_interes | ilocalizable
- `agente`, `historial` (jsonb), `intentos`, `notas`

## Reglas de negocio (NO romper)

1. Agente task-specific: solo temas de seguros/SOAT.
2. Texto libre (sendText) solo dentro de ventana de 24h. En frío: siempre plantilla.
3. Plantillas como categoría "utility" (recordatorio transaccional).
4. Habeas Data: no incluir datos sensibles en plantillas.
5. El agente se identifica como asistente virtual, nunca como persona.
6. Nunca inventar precios. Si no hay dato, decir que un asesor confirma.

## Estructura de archivos

```
soat-agent/
├── CLAUDE.md
├── .env.example
├── vercel.json                           # cron diario 8am Colombia (13:00 UTC)
├── supabase/schema.sql                   # tabla wa_mensajes (correr en Supabase)
├── app/
│   ├── page.tsx                          # panel de estado
│   ├── layout.tsx
│   └── api/
│       ├── whatsapp/route.ts             # webhook GET(verify) + POST(mensajes)
│       └── cron/recordatorios/route.ts   # envía plantillas a vencimientos
└── lib/
    ├── supabase.ts                       # cliente service role
    ├── whatsapp.ts                       # sendText / sendTemplate
    └── agent.ts                          # Claude + contexto CRM
```

## Convenciones

- Responder y comentar siempre en español.
- Entregar archivos completos, nunca diffs/fragmentos.
- Credenciales siempre por variables de entorno.
- Stack: Next.js + Supabase salvo que otro sea claramente mejor.

## Pasos de configuración (orden)

1. Correr `supabase/schema.sql` en el Supabase del seguro-crm.
2. Copiar `.env.example` a `.env.local` y completar todas las variables.
3. Subir a GitHub y conectar a Vercel.
4. En Vercel → Settings → Environment Variables: agregar las mismas variables.
5. Registrar el webhook en Meta: `https://tu-dominio.vercel.app/api/whatsapp`.
6. Crear y aprobar la plantilla `recordatorio_soat` (utility) en Meta Business Suite.
7. Probar enviándote un mensaje desde tu número de prueba.
