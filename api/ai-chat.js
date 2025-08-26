// api/ai-chat.js
module.exports = async (req, res) => {
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method === "HEAD")    return res.status(200).end();
  if (req.method === "GET")     return res.status(200).json({ ok: true, route: "ai-chat" });
  if (req.method !== "POST")    return res.status(405).json({ error: "Method not allowed" });

  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "Missing OPENAI_API_KEY" });

    let body = {};
    try { body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {}); } catch { body = {}; }

    const { history = [], message } = body;
    if (!message) return res.status(400).json({ error: "Missing message" });

    const messages = [
      { role: "system", content: "You are PrivacyX Guardian, a Web3 privacy assistant. Be precise and actionable." },
      ...history,
      { role: "user", content: message },
    ];

    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.3,
        messages,
      }),
    });

    const text = await r.text().catch(() => "");
    if (!r.ok) return res.status(r.status).json({ error: `OpenAI ${r.status}`, detail: text });

    const data = text ? JSON.parse(text) : {};
    const reply = data?.choices?.[0]?.message?.content?.trim() || "";
    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(500).json({ error: "Server error", detail: String(e) });
  }
};

