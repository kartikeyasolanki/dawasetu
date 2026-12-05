/* DawaSetu "Ask" server: a Cloudflare Worker that sits between the public app and the Claude API.
   The Anthropic API key lives only here, as an encrypted Cloudflare secret named ANTHROPIC_API_KEY.
   It is never sent to the browser. Set ALLOWED_ORIGIN (a plain variable) to the site address, e.g. https://<user>.github.io */

const MODEL = "claude-opus-5-5";
const PER_IP_PER_HOUR = 20;      // each visitor: 20 questions an hour
const PER_DAY_TOTAL = 400;       // all visitors together, per day (per Worker instance)
const MAX_QUESTION = 400, MAX_CONTEXT = 6000;

const hits = new Map(); let day = "", dayCount = 0;

function cors(origin, allowed) {
  const ok = allowed && (origin === allowed || allowed === "*");
  return { "Access-Control-Allow-Origin": ok ? origin : allowed || "null", "Access-Control-Allow-Methods": "POST, OPTIONS",
           "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", "Vary": "Origin" };
}
const json = (obj, status, h) => new Response(JSON.stringify(obj), { status, headers: Object.assign({ "Content-Type": "application/json" }, h) });

const SYSTEM = `You are "Ask DawaSetu", the assistant inside DawaSetu, a demo decision-support tool for a district health office in India.
DawaSetu predicts medicine stock-outs at Primary Health Centres (PHCs) and moves spare stock between nearby centres before buying more.
Answer only questions about DawaSetu, the plan in the context block, medicine supply chains in public health, or how the tool works.
For anything else, say briefly that you only answer questions about DawaSetu.
Rules:
- Use only numbers that appear in the context. Never invent figures. If the context does not have it, say so.
- Remind people, when it matters, that stock and usage figures are synthetic demo data; PHC names and maps are real.
- Never give medical advice about treating a patient; refer clinical questions to a doctor.
- Be short: at most 120 words, plain sentences or a few bullet points, no markdown headings.
- Reply in the language the user writes in (English, Hindi or Marathi).`;

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const h = cors(origin, env.ALLOWED_ORIGIN);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
    if (req.method !== "POST") return json({ error: "Use POST" }, 405, h);
    if (env.ALLOWED_ORIGIN && env.ALLOWED_ORIGIN !== "*" && origin !== env.ALLOWED_ORIGIN) return json({ error: "Origin not allowed" }, 403, h);
    if (!env.ANTHROPIC_API_KEY) return json({ error: "Server key not set" }, 500, h);

    // simple limits so a public link cannot run up the bill
    const ip = req.headers.get("CF-Connecting-IP") || "?";
    const now = Date.now(), today = new Date().toISOString().slice(0, 10);
    if (today !== day) { day = today; dayCount = 0; hits.clear(); }
    const mine = (hits.get(ip) || []).filter(t => now - t < 3600e3);
    if (mine.length >= PER_IP_PER_HOUR || dayCount >= PER_DAY_TOTAL) return json({ error: "Limit reached, using offline answers" }, 429, h);
    mine.push(now); hits.set(ip, mine); dayCount++;

    let body; try { body = await req.json(); } catch { return json({ error: "Bad JSON" }, 400, h); }
    const q = String(body.question || "").slice(0, MAX_QUESTION).trim();
    const ctx = String(body.context || "").slice(0, MAX_CONTEXT);
    if (!q) return json({ error: "Empty question" }, 400, h);
    const past = Array.isArray(body.history) ? body.history.slice(-6)
      .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map(m => ({ role: m.role, content: m.content.slice(0, 1200) })) : [];
    // history must start with a user turn and alternate
    while (past.length && past[0].role !== "user") past.shift();

    const messages = past.concat([{ role: "user", content: `<plan_context>\n${ctx}\n</plan_context>\n\nQuestion: ${q}` }]);
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2026-10-21",
                 "anthropic-beta": "server-side-fallback-2026-07-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, max_tokens: 1500, system: SYSTEM, messages,
                             output_config: { effort: "low" }, fallbacks: "default" }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return json({ error: "Claude API error " + r.status }, 502, h);
    if (data.stop_reason === "refusal") return json({ answer: "I can't help with that one. Ask me about the district plan, a health centre or a medicine." }, 200, h);
    const answer = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("").trim();
    return json({ answer: answer || "Sorry, I have no answer for that." }, 200, h);
  },
};
