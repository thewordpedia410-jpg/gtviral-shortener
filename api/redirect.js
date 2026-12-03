export default async function handler(req, res) {
  const urlObj = new URL(req.url, `https://${req.headers.host}`);
  const code = (
    urlObj.searchParams.get("s") ||
    urlObj.searchParams.get("code") ||
    urlObj.pathname.replace(/^\/+/, "")
  ).trim();

  if (!code || code === "favicon.ico") {
    res.setHeader("Content-Type", "text/html");
    return res.status(200).send(
      `<body style="font-family:sans-serif;display:flex;height:100vh;align-items:center;justify-content:center;background:#f0fdf4;color:#15803d;margin:0;">
        <h2>gtviral.xyz is Active</h2>
      </body>`
    );
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_KEY;

  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/links?code=eq.${encodeURIComponent(code)}&select=url`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
      }
    );

    const data = await response.json();

    if (data && data.length > 0 && data[0].url) {
      res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
      return res.redirect(302, data[0].url);
    }

    return res.status(404).send("Link not found");
  } catch (err) {
    return res.status(500).send("Server Error");
  }
}
