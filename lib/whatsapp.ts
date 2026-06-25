const BASE = `https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_ID}`;
const HEADERS = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
};

// Envía texto libre (solo válido dentro de ventana de 24h)
export async function sendText(to: string, text: string) {
  const res = await fetch(`${BASE}/messages`, {
    method: "POST",
    headers: HEADERS,
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: text },
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`WhatsApp sendText error: ${err}`);
  }
  return res.json();
}

// Envía plantilla aprobada (para iniciar conversación en frío)
// nombrePlantilla: "recordatorio_soat" | nombre exacto en Meta
// variables: array de strings en el orden de {{1}}, {{2}}...
export async function sendTemplate(
  to: string,
  nombrePlantilla: string,
  variables: string[] = []
) {
  const components =
    variables.length > 0
      ? [
          {
            type: "body",
            parameters: variables.map((v) => ({ type: "text", text: v })),
          },
        ]
      : [];

  const res = await fetch(`${BASE}/messages`, {
    method: "POST",
    headers: HEADERS,
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: nombrePlantilla,
        language: { code: "es" },
        components,
      },
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`WhatsApp sendTemplate error: ${err}`);
  }
  return res.json();
}
