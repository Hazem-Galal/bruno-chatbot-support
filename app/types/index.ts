// ─────────────────────────────────────────────────────────────
//  TypeScript types for Bruno-chatbot Support
//  All interfaces are strict; no `any` allowed.
// ─────────────────────────────────────────────────────────────

// ── Enums & literals ──────────────────────────────────────────

export type MessageRole = 'user' | 'assistant' | 'system'

export type MessageStatus =
  | 'sent'
  | 'streaming'
  | 'complete'
  | 'error'
  | 'stopped'

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed'

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'

export type TicketCategory =
  | 'billing'
  | 'technical'
  | 'shipping'
  | 'returns'
  | 'account'
  | 'general'

export type ThemeTemplate = 'ocean' | 'sunset' | 'forest'

export type ColorMode = 'light' | 'dark'

// ── Core domain types ─────────────────────────────────────────

export interface Message {
  id: string
  role: MessageRole
  content: string
  createdAt: string // ISO date string
  citations?: string[] // e.g. ['KB:Shipping', 'KB:Refunds']
  status: MessageStatus
  error?: string
}

export interface Session {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  messages: Message[]
}

export interface Ticket {
  id: string
  createdAt: string
  updatedAt: string
  status: TicketStatus
  priority: TicketPriority
  category: TicketCategory
  subject: string
  summary: string
  excerpt: string // first ~120 chars of the triggering user message
  name?: string
  email?: string
  sessionId?: string
}

// ── API DTOs ──────────────────────────────────────────────────

export interface ChatMessageDTO {
  role: MessageRole
  content: string
}

export interface ChatRequestDTO {
  messages: ChatMessageDTO[]
  sessionId: string
}

export interface TicketRequestDTO {
  priority: TicketPriority
  category: TicketCategory
  subject: string
  summary: string
  excerpt: string
  name?: string
  email?: string
  sessionId?: string
}

export interface TicketResponseDTO {
  ticket: Ticket
}

// ── Theme types ───────────────────────────────────────────────

export interface ThemeState {
  template: ThemeTemplate
  mode: ColorMode
}

// ── KB types ──────────────────────────────────────────────────

export interface KBSection {
  slug: string // e.g. 'shipping'
  title: string // e.g. 'Shipping'
  body: string
  score?: number
}

// ── Streaming parse helpers ───────────────────────────────────

export interface StreamChunk {
  type: 'delta' | 'done' | 'error'
  content?: string
  error?: string
}
