import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  adminDb,
  getBearerToken,
  loadStore,
  readBody,
  requireAdmin,
  saveProducts,
  saveSettings,
  sendJson,
} from "./_lib/store";
import { createTicket, replyToTicket, setTicketStatus } from "./_lib/tickets";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = getBearerToken(req);

  // GET - load store (public, optional auth for private data)
  if (req.method === "GET") {
    try {
      return sendJson(res, 200, await loadStore(token || undefined));
    } catch (error: any) {
      return sendJson(res, 500, { error: error.message || "Could not load store" });
    }
  }

  if (req.method !== "POST") return sendJson(res, 405, { error: "Method not allowed" });

  try {
    const body = readBody(req);

    // Bootstrap first owner — any authenticated user, no admin check
    if (body.action === "first-owner") {
      if (!token) return sendJson(res, 401, { error: "Missing auth token" });
      const { data, error } = await adminDb.auth.getUser(token);
      if (error || !data.user) return sendJson(res, 401, { error: "Invalid token" });

      const user = data.user;
      const discordId =
        user.app_metadata?.provider_id ||
        user.user_metadata?.provider_id ||
        user.user_metadata?.sub ||
        null;

      const { count, error: countError } = await adminDb
        .from("admin_members")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true);

      if (countError) return sendJson(res, 500, { error: "DB error" });
      if (count && count > 0) return sendJson(res, 200, { granted: false });

      const displayName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.user_metadata?.preferred_username ||
        null;

      const { error: insertError } = await adminDb.from("admin_members").upsert(
        { user_id: user.id, discord_id: discordId, display_name: displayName, role: "Owner", is_active: true },
        { onConflict: "user_id" }
      );

      if (insertError) {
        const { count: recheck } = await adminDb
          .from("admin_members")
          .select("id", { count: "exact", head: true })
          .eq("is_active", true);
        if (recheck && recheck > 0) return sendJson(res, 200, { granted: false });
        return sendJson(res, 500, { error: "Failed to create owner" });
      }

      return sendJson(res, 200, { granted: true });
    }

    if (body.action === "create-ticket") {
      if (!token) return sendJson(res, 401, { error: "Missing auth token" });
      const result = await createTicket(token, body);
      if (result.status !== 200) return sendJson(res, result.status, result.body);
      return sendJson(res, 200, { ...result.body, store: await loadStore(token) });
    }

    if (body.action === "reply-ticket") {
      if (!token) return sendJson(res, 401, { error: "Missing auth token" });
      const result = await replyToTicket(token, body);
      if (result.status !== 200) return sendJson(res, result.status, result.body);
      return sendJson(res, 200, { ...result.body, store: await loadStore(token) });
    }

    // All other actions require admin auth
    const auth = await requireAdmin(req);
    if (!auth.ok) return sendJson(res, auth.status, { error: auth.message });

    if (body.action === "save-settings") {
      const result = await saveSettings(body.settings || {}, body.appearance || {});
      if (result.error) throw result.error;
      return sendJson(res, 200, { ok: true, store: await loadStore(token) });
    }

    if (body.action === "save-products") {
      await saveProducts(body.products || []);
      return sendJson(res, 200, { ok: true, store: await loadStore(token) });
    }

    if (body.action === "save-admins") {
      await saveAdmins(body.admins || [], auth.user.id);
      return sendJson(res, 200, { ok: true, store: await loadStore(token) });
    }

    if (body.action === "set-ticket-status") {
      const result = await setTicketStatus(token, body);
      if (result.status !== 200) return sendJson(res, result.status, result.body);
      return sendJson(res, 200, { ...result.body, store: await loadStore(token) });
    }

    return sendJson(res, 400, { error: "Unknown action" });
  } catch (error: any) {
    return sendJson(res, 500, { error: error.message || "Dashboard action failed" });
  }
}

async function saveAdmins(admins: any[], currentUserId: string) {
  // Upsert each admin — prefer discord_id as conflict key (always unique), fall back to user_id
  for (const a of admins) {
    if (!a.discord_id && !a.user_id) continue;
    const conflictCol = a.discord_id ? "discord_id" : "user_id";
    await adminDb.from("admin_members").upsert(
      {
        discord_id: a.discord_id || null,
        user_id: a.user_id || null,
        display_name: a.name || null,
        role: a.role || "Admin",
        is_active: true,
      },
      { onConflict: conflictCol }
    );
  }

  // Soft-delete any active admin not present in the new list (never self-remove)
  const activeDiscordIds = admins.map((a: any) => a.discord_id).filter(Boolean);
  const activeUserIds = admins.map((a: any) => a.user_id).filter(Boolean);

  const { data: existing } = await adminDb
    .from("admin_members")
    .select("id, user_id, discord_id")
    .eq("is_active", true);

  for (const row of existing || []) {
    if (row.user_id === currentUserId) continue;
    const kept =
      (row.discord_id && activeDiscordIds.includes(row.discord_id)) ||
      (row.user_id && activeUserIds.includes(row.user_id));
    if (!kept) {
      await adminDb.from("admin_members").update({ is_active: false }).eq("id", row.id);
    }
  }
}
