import { NextRequest, NextResponse } from "next/server";
import { supabase } from "../../../../lib/supabase";
import { sendTemplate } from "../../../../lib/whatsapp";

// Corre diario a las 8am Colombia (13:00 UTC) via Vercel Cron
// Envía plantilla "recordatorio_soat" a clientes con SOAT por vencer en ≤30 días
export async function GET(req: NextRequest) {
  // Validar que la llamada viene de Vercel Cron
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const hoy    = new Date();
  const limite = new Date(hoy);
  limite.setDate(limite.getDate() + 30);

  const hoyStr    = hoy.toISOString().split("T")[0];
  const limiteStr = limite.toISOString().split("T")[0];

  // Clientes con SOAT que vence entre hoy y 30 días, que no hayan comprado ni rechazado
  const { data: clientes, error } = await supabase
    .from("soat_clientes")
    .select("nombre, telefono, placa, fecha_vencimiento")
    .gte("fecha_vencimiento", hoyStr)
    .lte("fecha_vencimiento", limiteStr)
    .not("fase", "in", '("compro","no_interes")');

  if (error) {
    console.error("Error leyendo clientes:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const resultados: { telefono: string; estado: string }[] = [];

  for (const cliente of clientes ?? []) {
    if (!cliente.telefono) continue;

    // Normalizar teléfono al formato wa_id (57XXXXXXXXXX)
    const waId = cliente.telefono.startsWith("57")
      ? cliente.telefono
      : `57${cliente.telefono}`;

    // Días restantes para el vencimiento
    const diasRestantes = Math.ceil(
      (new Date(cliente.fecha_vencimiento).getTime() - hoy.getTime()) /
        (1000 * 60 * 60 * 24)
    );

    try {
      // Variables de la plantilla recordatorio_soat:
      // {{1}} = nombre, {{2}} = placa, {{3}} = días restantes
      await sendTemplate(waId, "recordatorio_soat", [
        cliente.nombre,
        cliente.placa || "su vehículo",
        String(diasRestantes),
      ]);
      resultados.push({ telefono: waId, estado: "enviado" });
    } catch (err) {
      console.error(`Error enviando a ${waId}:`, err);
      resultados.push({ telefono: waId, estado: "error" });
    }
  }

  return NextResponse.json({
    enviados: resultados.filter((r) => r.estado === "enviado").length,
    errores:  resultados.filter((r) => r.estado === "error").length,
    detalle:  resultados,
  });
}
