import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Inicialización lazy: el cliente se crea la primera vez que se usa,
// no al importar el módulo (evita errores en build sin .env)
let _client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!_client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env");
    _client = createClient(url, key);
  }
  return _client;
}

// Proxy para que el resto del código use `supabase.from(...)` sin cambios
export const supabase = new Proxy({} as SupabaseClient, {
  get(_, prop: string) {
    return (getSupabase() as unknown as Record<string, unknown>)[prop];
  },
});
