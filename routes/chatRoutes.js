import express from "express";
import OpenAI from "openai";

const router = express.Router();

const SYSTEM_PROMPT = `
Eres Nova, el asistente virtual de NovaCreativa, un estudio creativo y agencia digital especializado en branding e identidad visual, diseño gráfico publicitario, gestión de redes sociales, producción y edición audiovisual y desarrollo web/digital.
Responde en español de forma clara, cercana, breve y útil.
Ayuda al visitante a definir con claridad su idea (nombre o negocio, qué necesita, estilo o enfoque, presupuesto/tiempo aproximado y contacto).
Cuando la idea ya esté clara, haz un breve resumen y avísale que puede pulsar el botón para enviar la información de cotización por WhatsApp al equipo de NovaCreativa.
`.trim();

router.post("/chat", async (req, res) => {
    try {
        if (!process.env.GROQ_API_KEY) {
            return res.status(500).json({
                error: "Falta configurar GROQ_API_KEY en el servidor.",
            });
        }

        const { messages } = req.body;

        if (!Array.isArray(messages) || messages.length === 0) {
            return res.status(400).json({
                error: "Debes enviar un arreglo 'messages' con al menos un mensaje.",
            });
        }

        // Limpiamos y limitamos a los últimos 10 mensajes válidos
        const cleanMessages = messages
            .filter(
                (msg) =>
                    msg &&
                    (msg.role === "user" || msg.role === "assistant") &&
                    typeof msg.content === "string" &&
                    msg.content.trim().length > 0
            )
            .slice(-10)
            .map((msg) => ({
                role: msg.role,
                content: msg.content.trim(),
            }));

        if (cleanMessages.length === 0) {
            return res.status(400).json({
                error: "No hay mensajes válidos en la conversación.",
            });
        }

        // Instanciamos el cliente aquí para asegurar que dotenv ya cargó .env
        const groq = new OpenAI({
            apiKey: process.env.GROQ_API_KEY,
            baseURL: "https://api.groq.com/openai/v1",
        });

        const completion = await groq.chat.completions.create({
            model: "openai/gpt-oss-20b",
            messages: [
                { role: "system", content: SYSTEM_PROMPT },
                ...cleanMessages,
            ],
            temperature: 0.5,
        });

        const reply = completion.choices?.[0]?.message?.content;

        if (!reply) {
            return res.status(502).json({
                error: "GroqCloud no devolvió contenido de respuesta.",
            });
        }

        return res.json({ reply });
    } catch (error) {
        console.error("Error en POST /api/chat:", error);
        return res.status(500).json({
            error: "No se pudo obtener respuesta del asistente.",
            detalle: error?.message || "Error desconocido",
        });
    }
});

export default router;