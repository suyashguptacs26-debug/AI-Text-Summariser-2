export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { source_text, mode, style } = req.body || {};
  const text = String(source_text || "").trim();

  if (text.length < 100 || text.length > 20000) {
    return res.status(400).json({ error: "Source text must be between 100 and 20,000 characters." });
  }

  const NS = { short: "1 to 2 sentences", medium: "3 to 4 sentences", long: "6 to 8 sentences" };
  const NB = { short: "2 to 3", medium: "4 to 5", long: "6 to 8" };
  if (!NS[mode]) {
    return res.status(400).json({ error: "Invalid mode." });
  }

  const prompt = style === "bullets"
    ? `Summarise the text below as ${NB[mode]} bullet points. Start every line with "- " and keep each bullet to one short sentence. Write in the same language as the text. Return only the bullet list, with no preface or heading.\n\n---\n${text}`
    : `Summarise the text below in ${NS[mode]}. Write in the same language as the text. Return only the summary, with no preface or formatting.\n\n---\n${text}`;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: "Server API key missing." });
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await response.json();
    const summary = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!response.ok || !summary) {
      return res.status(502).json({ error: data?.error?.message || "AI service error." });
    }

    return res.status(200).json({ summary: summary.trim() });
  } catch (err) {
    return res.status(502).json({ error: "Could not reach Gemini API." });
  }
}