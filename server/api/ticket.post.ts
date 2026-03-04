import { TicketRequestSchema } from '../utils/schemas'
import { checkRateLimit } from '../utils/rateLimit'

// ─────────────────────────────────────────────────────────────
//  POST /api/ticket
//  Creates a support ticket. MVP: returns the ticket object;
//  client persists it in localStorage. No server-side DB needed.
// ─────────────────────────────────────────────────────────────

export default defineEventHandler(async (event) => {
  // ── Rate limit ────────────────────────────────────────────
  const ip =
    getRequestHeader(event, 'x-forwarded-for')?.split(',')[0]?.trim() ??
    event.node.req.socket?.remoteAddress ??
    'unknown'
  checkRateLimit(ip, 10) // 10 tickets per 60s per IP

  // ── Parse & validate body ─────────────────────────────────
  const rawBody = await readBody(event)
  const parseResult = TicketRequestSchema.safeParse(rawBody)

  if (!parseResult.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid ticket data',
      data: parseResult.error.flatten(),
    })
  }

  const data = parseResult.data
  const now = new Date().toISOString()
  const id = `TKT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`

  const ticket = {
    id,
    createdAt: now,
    updatedAt: now,
    status: 'open' as const,
    priority: data.priority,
    category: data.category,
    subject: data.subject,
    summary: data.summary,
    excerpt: data.excerpt,
    name: data.name,
    email: data.email,
    sessionId: data.sessionId,
  }

  return { ticket }
})
