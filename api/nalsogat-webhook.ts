import { createClient } from "@supabase/supabase-js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Endast POST är tillåtet" });
  }

  const webhookSecret =
    process.env.NALSOGAT_WEBHOOK_SECRET || process.env.STUDION_WEBHOOK_SECRET;
  const incomingSecret =
    req.headers["x-webhook-secret"] || req.query?.secret || "";

  if (!webhookSecret || incomingSecret !== webhookSecret) {
    return res.status(401).json({ error: "Ogiltig webhook-nyckel" });
  }

  const githubPat = process.env.GITHUB_PAT;
  const supabaseUrl =
    process.env.VITE_SUPABASE_URL || "https://mcglpgfmyqscmemeszgd.supabase.co";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!githubPat || !serviceRoleKey) {
    return res.status(500).json({ error: "Servernycklar saknas i Vercel" });
  }

  const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  const record = body?.record;

  if (!record?.predikan_id || !record?.audio_url) {
    return res.status(200).json({ skipped: "Saknar predikan_id eller audio_url" });
  }

  // Undvik loop när automatiken själv sparar audio_url_en
  if (record.audio_url_en) {
    return res.status(200).json({ skipped: "Redan översatt" });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const { data: predikan } = await supabase
    .from("nalsogat_predikningar")
    .select("id, publicerad, oversatt_till_engelska")
    .eq("id", record.predikan_id)
    .maybeSingle();

  if (!predikan || !predikan.publicerad || predikan.oversatt_till_engelska) {
    return res
      .status(200)
      .json({ skipped: "Predikan är ej publicerad eller redan översatt" });
  }

  const ghRes = await fetch(
    "https://api.github.com/repos/daybreakinvest-cloud/motbild/dispatches",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${githubPat}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        event_type: "translate-nalsogat-sermon",
        client_payload: { predikan_id: record.predikan_id },
      }),
    }
  );

  if (!ghRes.ok) {
    const errText = await ghRes.text();
    return res.status(500).json({ error: `GitHub-fel: ${errText}` });
  }

  return res.status(200).json({ triggered: true, predikan_id: record.predikan_id });
}
