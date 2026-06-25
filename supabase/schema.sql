-- Tabla de mensajes WhatsApp (historial de conversaciones)
-- Correr en el Supabase del seguro-crm existente

CREATE TABLE IF NOT EXISTS wa_mensajes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wa_id         text NOT NULL,          -- número del cliente: 573001234567
  rol           text NOT NULL,          -- 'user' | 'assistant'
  contenido     text NOT NULL,
  created_at    timestamptz DEFAULT now()
);

-- Índice para recuperar historial por número rápidamente
CREATE INDEX IF NOT EXISTS wa_mensajes_wa_id_idx ON wa_mensajes (wa_id, created_at);

-- RLS: acceso solo con service role (el agente corre server-side)
ALTER TABLE wa_mensajes ENABLE ROW LEVEL SECURITY;
