export default async function handler(req, res) {
  const adminPass = process.env.ADMIN_PASSWORD;
  const reqPass = req.headers["x-admin-password"];

  if (!adminPass || reqPass !== adminPass) {
    return res.status(401).json({ error: "Invalid Admin Password" });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_KEY;
  const headers = {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
    "Content-Type": "application/json",
  };

  try {
    // 1. Get All Links
    if (req.method === "GET") {
      const r = await fetch(
        `${supabaseUrl}/rest/v1/links?select=code,url,created_at&order=created_at.desc`,
        { headers }
      );
      const data = await r.json();
      return res.status(200).json(Array.isArray(data) ? data : []);
    }

    // 2. Create New Link
    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
      let code = String(body.code || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
      const url = String(body.url || "").trim();

      if (!url || !/^https?:\/\//i.test(url)) {
        return res.status(400).json({ error: "Valid URL (https://...) enter karein" });
      }
      if (!code) {
        code = Math.random().toString(36).substring(2, 7);
      }

      const r = await fetch(`${supabaseUrl}/rest/v1/links`, {
        method: "POST",
        headers: { ...headers, Prefer: "return=representation" },
        body: JSON.stringify({ code, url }),
      });

      if (!r.ok) {
        const err = await r.json();
        if (err.code === "23505") {
          return res.status(409).json({ error: "Ye short code pehle se mojood hai" });
        }
        return res.status(400).json({ error: err.message || "Save failed" });
      }

      const saved = await r.json();
      return res.status(200).json(saved[0] || { code, url });
    }

    // 3. Delete Link
    if (req.method === "DELETE") {
      const urlObj = new URL(req.url, `https://${req.headers.host}`);
      const code = (urlObj.searchParams.get("code") || "").trim();
      if (!code) return res.status(400).json({ error: "Code missing" });

      await fetch(`${supabaseUrl}/rest/v1/links?code=eq.${encodeURIComponent(code)}`, {
        method: "DELETE",
        headers,
      });
      return res.status(200).json({ deleted: true, code });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
