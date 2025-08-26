// api/ai-tips.js
module.exports = async (req, res) => {
  // Autoriser OPTIONS/GET/HEAD (preflight, ping, preview)
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method === "HEAD")    return res.status(200).end();
  if (req.method === "GET")     return res.status(200).json({ ok: true, route: "ai-tips" });
  if (req.method !== "POST")    return res.status(405).json({ error: "Method not allowed" });

  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "Missing OPENAI_API_KEY" });

    // Body safe-parse (selon l'environnement Vercel, req.body peut être string ou objet)
    let body = {};
    try { body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {}); } catch { body = {}; }

    const { context } = body;
    if (!context) return res.status(400).json({ error: "Missing context" });

    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        messages: [
          { role: "system", content: "You are PrivacyX Guardian. Provide 3–5 concise, actionable on-chain privacy tips." },
          { role: "user", content: `Wallet context:\n${context}` },
        ],
      }),
    });

    const text = await r.text().catch(() => "");
    if (!r.ok) return res.status(r.status).json({ error: `OpenAI ${r.status}`, detail: text });

    const data = text ? JSON.parse(text) : {};
    const tips = data?.choices?.[0]?.message?.content?.trim() || "";
    return res.status(200).json({ tips });
  } catch (e) {
    return res.status(500).json({ error: "Server error", detail: String(e) });
  }
};

