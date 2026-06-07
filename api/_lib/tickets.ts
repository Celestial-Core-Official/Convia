import { adminDb, canPerformAdminAction, getSessionContext, writeDashboardEvent } from "./store.js";

const TICKET_STATUSES = new Set(["open", "pending", "closed"]);
const TICKET_PRIORITIES = new Set(["low", "med", "high"]);

function text(value: unknown, max: number) {
  return String(value || "")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, max);
}

function parseTicketId(value: unknown) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function priorityFromInput(value: unknown, subject: string, body: string) {
  const raw = String(value || "").toLowerCase();
  if (TICKET_PRIORITIES.has(raw)) return raw;

  const haystack = `${subject} ${body}`.toLowerCase();
  if (/(chargeback|refund|payment|paid|billing|ban|compromised|stolen)/.test(haystack)) return "high";
  if (/(key|license|hwid|executor|download|crash|not working|broken)/.test(haystack)) return "med";
  return "low";
}

function authProfile(user: any) {
  const meta = user.user_metadata || {};
  const name =
    meta.full_name ||
    meta.name ||
    meta.preferred_username ||
    meta.user_name ||
    user.email?.split("@")[0] ||
    "Customer";

  return {
    id: user.id,
    display_name: name,
    discord_id: user.app_metadata?.provider_id || meta.provider_id || meta.sub || null,
    discord_handle: meta.preferred_username || meta.user_name || meta.name || null,
    email: user.email || null,
    avatar_url: meta.avatar_url || null,
  };
}

async function ensureProfile(user: any) {
  await adminDb.from("profiles").upsert(authProfile(user), { onConflict: "id" });
}

async function productIdOrNull(value: unknown) {
  const id = text(value, 120);
  if (!id) return null;
  const { data } = await adminDb.from("products").select("id").eq("id", id).maybeSingle();
  return data?.id || null;
}

export async function createTicket(token: string, payload: any) {
  const session = await getSessionContext(token);
  if (!session.user) return { status: 401, body: { error: "Missing or invalid auth token" } };

  const subject = text(payload.subject, 120);
  const message = text(payload.message || payload.body, 4000);
  if (subject.length < 4) return { status: 400, body: { error: "Ticket subject is too short" } };
  if (message.length < 10) return { status: 400, body: { error: "Ticket message is too short" } };

  await ensureProfile(session.user);

  const productId = await productIdOrNull(payload.productId);
  const priority = priorityFromInput(payload.priority, subject, message);
  const { data: ticket, error: ticketError } = await adminDb
    .from("tickets")
    .insert({
      user_id: session.user.id,
      product_id: productId,
      subject,
      status: "open",
      priority,
      metadata: { source: "account" },
    })
    .select("id")
    .single();

  if (ticketError) throw ticketError;

  const { error: messageError } = await adminDb.from("ticket_messages").insert({
    ticket_id: ticket.id,
    author_id: session.user.id,
    author_type: "user",
    body: message,
  });
  if (messageError) throw messageError;

  await adminDb.from("tickets").update({ updated_at: new Date().toISOString() }).eq("id", ticket.id);
  await writeDashboardEvent(session.user, "create-ticket", `Opened ticket #${ticket.id}: ${subject}`, 285);
  return { status: 200, body: { ok: true, ticketId: ticket.id } };
}

export async function replyToTicket(token: string, payload: any) {
  const session = await getSessionContext(token);
  if (!session.user) return { status: 401, body: { error: "Missing or invalid auth token" } };

  const ticketId = parseTicketId(payload.ticketId || payload.id);
  const message = text(payload.message || payload.body, 4000);
  if (!ticketId) return { status: 400, body: { error: "Invalid ticket id" } };
  if (message.length < 1) return { status: 400, body: { error: "Reply cannot be empty" } };

  const { data: ticket, error: ticketError } = await adminDb
    .from("tickets")
    .select("id, user_id, status")
    .eq("id", ticketId)
    .maybeSingle();
  if (ticketError) throw ticketError;
  if (!ticket) return { status: 404, body: { error: "Ticket not found" } };
  if (ticket.status === "closed") {
    return { status: 409, body: { error: "Closed tickets cannot receive replies" } };
  }

  const requestedAuthor = payload.as === "user" ? "user" : session.isAdmin ? "admin" : "user";
  if (requestedAuthor === "admin" && !canPerformAdminAction(session.role, "reply-ticket-admin")) {
    return { status: 403, body: { error: "Ticket access required" } };
  }
  if (requestedAuthor === "user" && ticket.user_id !== session.user.id) {
    return { status: 403, body: { error: "You cannot reply to this ticket" } };
  }
  await ensureProfile(session.user);

  const { error: messageError } = await adminDb.from("ticket_messages").insert({
    ticket_id: ticketId,
    author_id: session.user.id,
    author_type: requestedAuthor,
    body: message,
  });
  if (messageError) throw messageError;

  const { error: updateError } = await adminDb
    .from("tickets")
    .update({
      status: requestedAuthor === "admin" ? "pending" : "open",
      updated_at: new Date().toISOString(),
    })
    .eq("id", ticketId);
  if (updateError) throw updateError;

  await writeDashboardEvent(session.user, "reply-ticket", `Replied to ticket #${ticketId}`, requestedAuthor === "admin" ? 35 : 285);

  return { status: 200, body: { ok: true } };
}

export async function setTicketStatus(token: string, payload: any) {
  const session = await getSessionContext(token);
  if (!session.user) return { status: 401, body: { error: "Missing or invalid auth token" } };
  if (!canPerformAdminAction(session.role, "set-ticket-status")) return { status: 403, body: { error: "Ticket access required" } };

  const ticketId = parseTicketId(payload.ticketId || payload.id);
  const status = String(payload.status || "").toLowerCase();
  if (!ticketId) return { status: 400, body: { error: "Invalid ticket id" } };
  if (!TICKET_STATUSES.has(status)) return { status: 400, body: { error: "Invalid ticket status" } };

  const { error } = await adminDb
    .from("tickets")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", ticketId);
  if (error) throw error;

  return { status: 200, body: { ok: true } };
}
