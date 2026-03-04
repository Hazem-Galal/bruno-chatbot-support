import { defineStore } from 'pinia'
import { useLocalStorage } from '@vueuse/core'
import { v4 as uuidv4 } from 'uuid'
import type { Session, Message, Ticket, MessageStatus } from '~/types'

// ─────────────────────────────────────────────────────────────
//  Pinia Chat Store
//  Manages sessions, messages, and tickets.
//  Persisted to localStorage via @vueuse/core.
// ─────────────────────────────────────────────────────────────

export const useChatStore = defineStore('chat', () => {
  // ── Persistent state ─────────────────────────────────────
  const sessions = useLocalStorage<Session[]>('prono:sessions', [])
  const activeSessionId = useLocalStorage<string | null>(
    'prono:activeSession',
    null,
  )
  const tickets = useLocalStorage<Ticket[]>('prono:tickets', [])

  // ── Computed ─────────────────────────────────────────────
  const activeSession = computed<Session | null>(
    () => sessions.value.find((s) => s.id === activeSessionId.value) ?? null,
  )

  const activeMessages = computed<Message[]>(
    () => activeSession.value?.messages ?? [],
  )

  const sortedSessions = computed<Session[]>(() =>
    [...sessions.value].sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    ),
  )

  // ── Session actions ───────────────────────────────────────

  function createSession(title = 'New Conversation'): Session {
    const now = new Date().toISOString()
    const session: Session = {
      id: uuidv4(),
      title,
      createdAt: now,
      updatedAt: now,
      messages: [],
    }
    sessions.value = [session, ...sessions.value]
    activeSessionId.value = session.id
    return session
  }

  function setActiveSession(id: string): void {
    activeSessionId.value = id
  }

  function deleteSession(id: string): void {
    sessions.value = sessions.value.filter((s) => s.id !== id)
    if (activeSessionId.value === id) {
      activeSessionId.value = sessions.value[0]?.id ?? null
    }
  }

  function clearSession(id: string): void {
    const session = sessions.value.find((s) => s.id === id)
    if (!session) return
    session.messages = []
    session.updatedAt = new Date().toISOString()
    session.title = 'New Conversation'
  }

  function renameSession(id: string, title: string): void {
    const session = sessions.value.find((s) => s.id === id)
    if (!session) return
    session.title = title.trim() || 'New Conversation'
    session.updatedAt = new Date().toISOString()
  }

  // ── Message actions ───────────────────────────────────────

  function addMessage(
    sessionId: string,
    message: Omit<Message, 'id' | 'createdAt'>,
  ): Message {
    const session = sessions.value.find((s) => s.id === sessionId)
    if (!session) throw new Error(`Session ${sessionId} not found`)

    const fullMessage: Message = {
      ...message,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
    }
    session.messages = [...session.messages, fullMessage]
    session.updatedAt = new Date().toISOString()

    // Auto-title the session from first user message
    if (session.title === 'New Conversation' && message.role === 'user') {
      session.title =
        message.content.slice(0, 60) +
        (message.content.length > 60 ? '…' : '')
    }

    return fullMessage
  }

  function updateMessage(
    sessionId: string,
    messageId: string,
    patch: Partial<Pick<Message, 'content' | 'status' | 'citations' | 'error'>>,
  ): void {
    const session = sessions.value.find((s) => s.id === sessionId)
    if (!session) return
    const idx = session.messages.findIndex((m) => m.id === messageId)
    if (idx === -1) return
    session.messages[idx] = { ...session.messages[idx], ...patch } as Message
    session.updatedAt = new Date().toISOString()
  }

  function removeLastAssistantMessage(sessionId: string): void {
    const session = sessions.value.find((s) => s.id === sessionId)
    if (!session) return
    const lastIdx = [...session.messages]
      .reverse()
      .findIndex((m) => m.role === 'assistant')
    if (lastIdx === -1) return
    const realIdx = session.messages.length - 1 - lastIdx
    session.messages = session.messages.filter((_, i) => i !== realIdx)
    session.updatedAt = new Date().toISOString()
  }

  function setMessageStatus(
    sessionId: string,
    messageId: string,
    status: MessageStatus,
  ): void {
    updateMessage(sessionId, messageId, { status })
  }

  // ── Ticket actions ────────────────────────────────────────

  function addTicket(ticket: Ticket): void {
    tickets.value = [ticket, ...tickets.value]
  }

  // ── Ensure a session always exists ───────────────────────

  function ensureActiveSession(): string {
    if (activeSessionId.value) {
      const exists = sessions.value.some((s) => s.id === activeSessionId.value)
      if (exists) return activeSessionId.value
    }
    const session = createSession()
    return session.id
  }

  return {
    // State
    sessions,
    activeSessionId,
    tickets,
    // Computed
    activeSession,
    activeMessages,
    sortedSessions,
    // Session actions
    createSession,
    setActiveSession,
    deleteSession,
    clearSession,
    renameSession,
    ensureActiveSession,
    // Message actions
    addMessage,
    updateMessage,
    removeLastAssistantMessage,
    setMessageStatus,
    // Ticket actions
    addTicket,
  }
})
