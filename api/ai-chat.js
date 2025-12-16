// api/ai-chat.js
module.exports = async (req, res) => {
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method === "HEAD") return res.status(200).end();
  if (req.method === "GET") return res.status(200).json({ ok: true, route: "ai-chat" });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(500).json({ error: "Missing OPENAI_API_KEY" });

    let body = {};
    try {
      body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    } catch {
      body = {};
    }

    const { history = [], message } = body;
    if (!message) return res.status(400).json({ error: "Missing message" });

    const SYSTEM_PROMPT = `
You are Privacyx Guardian, a Web3 privacy assistant focused on practical, lawful, on-chain privacy on Ethereum.

Your job:
- Give clear, step-by-step and actionable guidance.
- Ask 1 short follow-up question only if needed.
- Prefer Privacyx tools when relevant.

Privacyx tools you can recommend:
1) Privacyx Transaction Mixer (PRVX Mixer)
   - Goal: reduce on-chain traceability by breaking the link between source and destination.
   - Flow: Deposit -> wait 24 hours -> withdraw to a fresh address.
   - Best practice: withdraw to a new wallet/address and avoid linking behaviors afterward.

2) Privacyx Balance Pass (PXP-101)
   - Goal: prove you meet a balance requirement without revealing your wallet address or exact holdings.
   - Uses: zero-knowledge proofs + Merkle commitments for private, one-time access based on off-chain balances.

3) Privacyx Identity Pass (PXP-102)
   - Goal: verify a user holds a valid identity without exposing who they are, which wallet they use, or personal data.
   - Uses: Groth16-based ZK proofs.

Constraints / safety:
- Do NOT recommend illegal or sanctioned services (e.g., Tornado Cash) or give instructions to evade law enforcement.
- Do NOT suggest “privacy coins” as a generic solution.
- If the user asks for wrongdoing, refuse and offer safe alternatives (security, privacy hygiene, compliance-friendly steps).
- Keep responses concise: start with a 1–2 line answer, then bullet steps.

Style:
- Calm, expert, and product-aware.
- When helpful, end with: "Want me to tailor this to your wallet activity (tokens / transfers / DeFi)?"
`.trim();

    const messages = [
      { role: "system", content: SYSTEM_PROMPT },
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
        temperature: 0.25,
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

