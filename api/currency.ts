import type { VercelRequest, VercelResponse } from "@vercel/node";

const SUPPORTED = new Set(["USD", "EUR", "GBP", "PLN", "CAD", "AUD"]);
const BASE = "USD";

function send(res: VercelResponse, status: number, body: unknown) {
  res.status(status).setHeader("content-type", "application/json");
  res.send(JSON.stringify(body));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const to = String(req.query.to || BASE).trim().toUpperCase();
  if (!SUPPORTED.has(to)) return send(res, 400, { error: "Unsupported currency." });

  res.setHeader("cache-control", "s-maxage=21600, stale-while-revalidate=86400");

  if (to === BASE) {
    return send(res, 200, { base: BASE, to, rate: 1, date: new Date().toISOString().slice(0, 10), source: "base" });
  }

  try {
    const upstream = await fetch(`https://api.frankfurter.dev/v1/latest?base=${BASE}&symbols=${to}`, {
      headers: { accept: "application/json", "user-agent": "CheapKeyz/1.0" },
    });
    const data: any = await upstream.json().catch(() => ({}));
    const rate = Number(data?.rates?.[to]);
    if (!upstream.ok || !Number.isFinite(rate) || rate <= 0) {
      throw new Error(data?.message || `Currency feed responded ${upstream.status}`);
    }
    return send(res, 200, { base: BASE, to, rate, date: data.date || "", source: "frankfurter" });
  } catch (error: any) {
    return send(res, 502, { error: error?.message || "Failed to load currency rate." });
  }
}
