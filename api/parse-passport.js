// Vercel Serverless Function: Real AI Tech Passport & Interior Reference Analyzer (Gemini Vision API)
// Configure GEMINI_API_KEY in Vercel Environment Variables to enable 1-click AI recognition for all users.

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  const apiKey = process.env.GEMINI_API_KEY || "";

  if (req.method === "GET") {
    return res.status(200).json({
      configured: Boolean(apiKey),
      model: "gemini-2.5-flash",
      capabilities: ["passport_to_json", "reference_style_analysis"]
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!apiKey) {
    return res.status(200).json({
      configured: false,
      fallback: true,
      message: "GEMINI_API_KEY не задан в настройках Vercel. Используйте встроенный 2D-конструктор поверх фото и локальное считывание палитры."
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const { imageBase64, mimeType = "image/jpeg", mode = "passport", floor = 1 } = body;

    if (!imageBase64) {
      return res.status(400).json({ error: "imageBase64 is required" });
    }

    const cleanB64 = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;

    const prompt = mode === "reference"
      ? `You are a senior interior designer. Analyze this interior photo and return ONLY valid JSON:
{
  "styleId": one of ["japandi","minimalism","scandi","modern_classic","neoclassic","loft","contemporary","wabisabi","mediterranean","midcentury"],
  "styleLabel": "Russian name of detected style",
  "base60": "#RRGGBB main wall/ceiling color",
  "sec30": "#RRGGBB floor/wood/large furniture color",
  "acc10": "#RRGGBB accent/hardware/decor color",
  "summary": "Short 1-2 sentence Russian design recommendation based on this photo"
}`
      : `You are an architectural CAD engineer reading a Russian/CIS BTI floor plan / technical passport (техпаспорт) for floor ${floor}.
Extract the rooms as a clean rectangular grid layout in meters starting at (0,0) top-left.
Return ONLY valid JSON with this exact schema:
{
  "title": "Short Russian name of apartment/house",
  "ceilingHeight": 2.85,
  "rooms": [
    {
      "name": "Russian room name (e.g. Гостиная, Кухня, Спальня, Санузел, Прихожая)",
      "type": one of ["living","kitchen","bath","hall","wardrobe","tech"],
      "x": number (meters from left),
      "z": number (meters from top),
      "sx": number (width in meters, 1.0..12.0),
      "sz": number (depth in meters, 1.0..12.0),
      "area": number (square meters),
      "windows": ["top" | "bottom" | "left" | "right"],
      "doorSide": "top" | "bottom" | "left" | "right"
    }
  ],
  "notes": "Short Russian summary of detected rooms and openings"
}
Ensure rooms pack together without overlapping, and coordinates are accurate to 0.05m.`;

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(apiUrl, {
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
          temperature: 0.15,
          responseMimeType: "application/json"
        }
      })
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      return res.status(502).json({ error: "Gemini API error", details: errText.slice(0, 300) });
    }

    const data = await upstream.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawText);

    return res.status(200).json({
      configured: true,
      mode,
      floor,
      result: parsed
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to parse image", message: err.message });
  }
}
