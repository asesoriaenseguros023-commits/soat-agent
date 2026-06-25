import { supabase } from "../lib/supabase";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { count: totalMensajes } = await supabase
    .from("wa_mensajes")
    .select("*", { count: "exact", head: true });

  const { data: ultimosRaw } = await supabase
    .from("wa_mensajes")
    .select("wa_id, rol, contenido, created_at")
    .order("created_at", { ascending: false })
    .limit(20);

  const conversaciones = new Map<string, { wa_id: string; ultimo: string; fecha: string }>();
  for (const m of ultimosRaw ?? []) {
    if (!conversaciones.has(m.wa_id)) {
      conversaciones.set(m.wa_id, {
        wa_id: m.wa_id,
        ultimo: m.contenido.slice(0, 80),
        fecha: new Date(m.created_at).toLocaleString("es-CO", { timeZone: "America/Bogota" }),
      });
    }
  }

  return (
    <main style={{ fontFamily: "system-ui", maxWidth: 700, margin: "40px auto", padding: "0 16px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>
        Agente SOAT — WhatsApp
      </h1>
      <p style={{ color: "#64748b", marginBottom: 24 }}>
        Panel de estado · Asesoría en Seguros Tocancipá
      </p>

      <div style={{ background: "#f1f5f9", borderRadius: 12, padding: "16px 20px", marginBottom: 24 }}>
        <span style={{ fontSize: 32, fontWeight: 800 }}>{totalMensajes ?? 0}</span>
        <span style={{ color: "#64748b", marginLeft: 8 }}>mensajes totales</span>
      </div>

      <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Últimas conversaciones</h2>
      {conversaciones.size === 0 ? (
        <p style={{ color: "#94a3b8" }}>Aún no hay conversaciones.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[...conversaciones.values()].map((c) => (
            <div key={c.wa_id} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: "12px 16px" }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>+{c.wa_id}</div>
              <div style={{ color: "#64748b", fontSize: 13, marginTop: 2 }}>{c.ultimo}…</div>
              <div style={{ color: "#94a3b8", fontSize: 12, marginTop: 4 }}>{c.fecha}</div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
