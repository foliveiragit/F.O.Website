const SUPABASE_URL = process.env.SUPABASE_URL || "https://juxvfcmujivwnfupawqk.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp1eHZmY211aml2d25mdXBhd3FrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAxNDkxNzEsImV4cCI6MjA5NTcyNTE3MX0.JCW6x6-kdcBXYaeOARcQPsmAgjkipNF0VAwiO01YCok";

function isAuthorized(req) {
  if (!process.env.CRON_SECRET) {
    return true;
  }

  return req.headers.authorization === `Bearer ${process.env.CRON_SECRET}`;
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  if (!isAuthorized(req)) {
    return res.status(401).json({ error: "Unauthorized." });
  }

  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/keepalive_ping`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
    });

    if (response.status !== 200 && response.status !== 204) {
      const body = await response.text();
      console.error("Supabase keepalive failed", response.status, body);
      return res.status(502).json({ error: "Supabase keepalive failed.", status: response.status });
    }

    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Supabase keepalive error", error);
    return res.status(500).json({ error: "Supabase keepalive error." });
  }
}
