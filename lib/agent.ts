import Anthropic from "@anthropic-ai/sdk";
import { supabase } from "./supabase";

const claude = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Busca al cliente por número de WhatsApp en soat_clientes
async function buscarCliente(waId: string) {
  // El teléfono en soat_clientes puede estar sin prefijo 57 o con él
  const { data } = await supabase
    .from("soat_clientes")
    .select("nombre, telefono, placa, fecha_vencimiento, fase, agente")
    .or(`telefono.eq.${waId},telefono.eq.${waId.replace(/^57/, "")}`)
    .maybeSingle();
  return data;
}

// Recupera los últimos N mensajes del historial
async function obtenerHistorial(waId: string, limite = 20) {
  const { data } = await supabase
    .from("wa_mensajes")
    .select("rol, contenido")
    .eq("wa_id", waId)
    .order("created_at", { ascending: true })
    .limit(limite);
  return data ?? [];
}

// Guarda un turno de conversación
async function guardarMensaje(waId: string, rol: "user" | "assistant", contenido: string) {
  await supabase.from("wa_mensajes").insert({ wa_id: waId, rol, contenido });
}

// Procesa el mensaje entrante y devuelve la respuesta del agente
export async function procesarMensaje(waId: string, textoUsuario: string): Promise<string> {
  // 1. Contexto del cliente
  const cliente = await buscarCliente(waId);
  const infoCliente = cliente
    ? `Nombre: ${cliente.nombre}
Placa: ${cliente.placa || "no registrada"}
Vencimiento SOAT: ${cliente.fecha_vencimiento || "no registrado"}
Estado en CRM: ${cliente.fase || "pendiente"}
Agente asignado: ${cliente.agente || "Sin asignar"}`
    : "Cliente no encontrado en la base de datos.";

  // 2. Historial de conversación
  const historial = await obtenerHistorial(waId);
  const mensajesHistorial: Anthropic.MessageParam[] = historial.map((m) => ({
    role: m.rol as "user" | "assistant",
    content: m.contenido,
  }));

  // 3. Guardar mensaje del usuario
  await guardarMensaje(waId, "user", textoUsuario);

  // 4. Llamar a Claude
  const respuesta = await claude.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 400,
    system: `Eres el asistente virtual de Asesoría en Seguros Tocancipá.
Tu única función es ayudar con temas de SOAT y seguros. Si te preguntan algo diferente, redirige amablemente a un asesor humano.
Nunca inventes precios ni fechas. Si no tienes el dato, di que un asesor lo confirma.
Sé amable, breve y directo. Responde siempre en español.
Datos del cliente:
${infoCliente}`,
    messages: [
      ...mensajesHistorial,
      { role: "user", content: textoUsuario },
    ],
  });

  const textoRespuesta =
    respuesta.content[0].type === "text" ? respuesta.content[0].text : "";

  // 5. Guardar respuesta del asistente
  await guardarMensaje(waId, "assistant", textoRespuesta);

  return textoRespuesta;
}
