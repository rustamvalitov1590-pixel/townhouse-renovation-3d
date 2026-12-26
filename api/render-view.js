// Vercel Serverless Function: Photorealistic AI Interior Render from Live 3D Camera Frame
// Set GEMINI_API_KEY in Vercel Project Settings -> Environment Variables to enable 1-click AI photo renders.

export const config = {
  api: { bodyParser: { sizeLimit: "12mb" } }
};

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const apiKey = process.env.GEMINI_API_KEY;
  if (req.method === "GET") {
    return res.status(200).json({ configured: Boolean(apiKey), engine: "gemini-image" });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const {
      imageBase64,
      mimeType = "image/png",
      styleName = "Тёплый минимализм (Japandi)",
      palette = {},
      materials = {},
      atmosphere = "day",
      roomName = "Интерьер",
      fixturesSummary = ""
    } = req.body || {};

    if (!imageBase64) return res.status(400).json({ error: "Missing 3D snapshot imageBase64" });

    const isNight = atmosphere === "night";
    const prompt = [
      `Transform this 3D architectural viewport screenshot into a photorealistic, Architectural Digest magazine-quality interior photograph.`,
      `CRITICAL GEOMETRY LOCK: Preserve the EXACT camera angle, wall positions, room proportions, staircase, windows, doors, and every piece of furniture and lighting fixture placement from the input 3D image. Do NOT add or remove walls or rearrange furniture.`,
      `Room context: ${roomName}. Interior style: ${styleName}.`,
      `Color palette (60/30/10): base walls ${palette.base64 || palette.base60 || "#f6f3ec"}, wood & textiles ${palette.sec30 || "#c8a47e"}, accents ${palette.acc10 || "#3c352f"}.`,
      materials.floor ? `Materials: floor ${materials.floor}, walls ${materials.walls || "matte architectural plaster"}, countertops ${materials.counter || "light stone"}, hardware ${materials.accent || "brushed bronze / matte black"}.` : "",
      fixturesSummary ? `Lighting fixtures present: ${fixturesSummary}.` : "",
      isNight
        ? `Lighting atmosphere: COZY ARCHITECTURAL EVENING / TWILIGHT. Warm 2700K-3000K glowing designer chandeliers, recessed magnetic track spots, warm up-down wall sconces casting soft light cones on matte plaster walls, hidden warm LED curtain cove lighting, realistic warm shadows and soft bounce light, deep blue evening sky outside the windows.`
        : `Lighting atmosphere: NATURAL SOFT DAYLIGHT. Realistic warm morning/afternoon sunlight streaming naturally through the windows, soft diffused sky bounce light, realistic subtle floor reflections on engineered oak planks, soft linen curtains framing windows, tactile bouclé sofa upholstery, ultra-clean photorealistic interior photography shot on 24mm architectural tilt-shift lens.`
    ].filter(Boolean).join(" ");

    if (!apiKey) {
      return res.status(200).json({
        configured: false,
        fallback: true,
        prompt,
        message: "GEMINI_API_KEY не задан в Vercel — доступен HD-снимок 3D-сцены и готовый промпт для AI-рендера."
      });
    }

    const cleanB64 = String(imageBase64).replace(/^data:[^;]+;base64,/, "");
    const models = ["gemini-2.5-flash-image-preview", "gemini-2.0-flash-exp-image-generation"];
    let lastErr = "";

    for (const model of models) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const geminiRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: cleanB64 } }
            ]
          }],
          generationConfig: {
            responseModalities: ["IMAGE", "TEXT"]
          }
        })
      });

      if (!geminiRes.ok) {
        lastErr = (await geminiRes.text()).slice(0, 300);
        continue;
      }

      const data = await geminiRes.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find(p => p.inlineData?.data || p.inline_data?.data);
      const outData = imgPart?.inlineData?.data || imgPart?.inline_data?.data;
      const outMime = imgPart?.inlineData?.mimeType || imgPart?.inline_data?.mime_type || "image/png";

      if (outData) {
        return res.status(200).json({
          configured: true,
          model,
          prompt,
          imageDataUrl: `data:${outMime};base64,${outData}`
        });
      }
      lastErr = "Model returned no image part";
    }

    return res.status(200).json({
      configured: true,
      fallback: true,
      prompt,
      message: `Не удалось получить AI-рендер (${lastErr || "попробуйте снова"}), доступен HD-снимок 3D-сцены.`
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Render API error" });
  }
}
