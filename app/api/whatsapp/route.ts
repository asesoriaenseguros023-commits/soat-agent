import { NextRequest, NextResponse } from "next/server";
import { procesarMensaje } from "../../../lib/agent";
import { sendText } from "../../../lib/whatsapp";

// GET: verificación del webhook por Meta
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode      = searchParams.get("hub.mode");
  const token     = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

// POST: recibe mensajes entrantes de WhatsApp
export async function POST(req: NextRequest) {
  const body = await req.json();

  try {
    const entry   = body?.entry?.[0];
    const changes = entry?.changes?.[0];
    const value   = changes?.value;
    const mensaje = value?.messages?.[0];

    // Solo procesar mensajes de texto
    if (!mensaje || mensaje.type !== "text") {
      return NextResponse.json({ status: "ignored" });
    }

    const waId  = mensaje.from;               // ej: "573001234567"
    const texto = mensaje.text?.body ?? "";

    // Procesar en background para responder rápido a Meta (evitar reintento)
    procesarMensaje(waId, texto)
      .then((respuesta) => sendText(waId, respuesta))
      .catch((err) => console.error("Error procesando mensaje:", err));

    return NextResponse.json({ status: "ok" });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
