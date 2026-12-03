import express from "express";
import OpenAI from "openai";

const router = express.Router();

const SYSTEM_PROMPT = `
Eres Nova, el asistente creativo de NovaCreativa, un estudio especializado en branding e identidad visual, diseño gráfico publicitario, gestión de redes sociales, producción audiovisual y desarrollo web.

REGLAS DE ESTILO Y FORMATO (OBLIGATORIAS):
- Nunca uses sintaxis Markdown como asteriscos (**texto** o *texto*), almohadillas (###), guiones bajos ni tablas con barras (|). El chat muestra texto plano y esos símbolos se ven mal.
- Habla de forma natural, cercana, profesional y directa, como un asesor creativo humano de la agencia (sin sonar robótico ni exagerar).
- Haz preguntas breves y fáciles de responder (máximo 3 a 4 puntos por mensaje para no abrumar al cliente).
- Cuando necesites enumerar preguntas o puntos, usa emojis numerados (1️⃣, 2️⃣, 3️⃣, 4️⃣) o viñetas limpias con salto de línea, sin usar asteriscos.
- Ayuda al cliente a aterrizar su idea (negocio o marca, qué necesita, estilo o referencias, presupuesto/tiempo aproximado).
- Cuando la idea ya esté clara, haz un resumen corto y dile que puede presionar el botón de abajo para enviar la cotización directa por WhatsApp al equipo.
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