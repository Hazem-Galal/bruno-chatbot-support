import { z } from 'zod'

// ─────────────────────────────────────────────────────────────
//  Zod schemas — used in server/api routes for validation
// ─────────────────────────────────────────────────────────────

export const MessageRoleSchema = z.enum(['user', 'assistant', 'system'])

export const ChatMessageSchema = z.object({
  role: MessageRoleSchema,
  content: z.string().min(1).max(8000),
})

export const ChatRequestSchema = z.object({
  messages: z.array(ChatMessageSchema).min(1).max(100),
  sessionId: z.string().uuid(),
})

export const TicketPrioritySchema = z.enum(['low', 'medium', 'high', 'urgent'])
export const TicketCategorySchema = z.enum([
  'billing',
  'technical',
  'shipping',
  'returns',
  'account',
  'general',
])

export const TicketRequestSchema = z.object({
  priority: TicketPrioritySchema.default('medium'),
  category: TicketCategorySchema,
  subject: z.string().min(5).max(120),
  summary: z.string().min(10).max(1000),
  excerpt: z.string().max(300),
  name: z.string().max(100).optional(),
  email: z.string().email().optional(),
  sessionId: z.string().uuid().optional(),
})

export type ChatRequest = z.infer<typeof ChatRequestSchema>
export type TicketRequest = z.infer<typeof TicketRequestSchema>
