import { useChatStore } from '~/stores/chat'
import type { StreamChunk, Message } from '~/types'

// ─────────────────────────────────────────────────────────────
//  useChat composable
//  Handles streaming fetch, stop/regenerate/copy UX behaviors.
// ─────────────────────────────────────────────────────────────

const ESCALATION_TRIGGERS = [
  'human',
  'agent',
  'person',
  'talk to someone',
  'speak with',
  'representative',
  'real person',
  'escalate',
  'frustrated',
  'angry',
  'unacceptable',
  'terrible',
  'awful',
]

export function useChat() {
  const chatStore = useChatStore()

  const isStreaming = ref(false)
  const error = ref<string | null>(null)
  const showTicketModal = ref(false)
  const escalationExcerpt = ref('')

  let abortController: AbortController | null = null

  // ── Check if message triggers escalation ─────────────────

  function shouldEscalate(content: string): boolean {
    const lower = content.toLowerCase()
    return ESCALATION_TRIGGERS.some((trigger) => lower.includes(trigger))
  }

  // ── Send message ──────────────────────────────────────────

  async function sendMessage(content: string): Promise<void> {
    if (!content.trim() || isStreaming.value) return

    error.value = null
    const sessionId = chatStore.ensureActiveSession()

    // Check for escalation trigger
    if (shouldEscalate(content)) {
      escalationExcerpt.value = content.slice(0, 300)
      // Still send the message, then show modal after assistant responds
    }

    // Add user message
    chatStore.addMessage(sessionId, {
      role: 'user',
      content: content.trim(),
      status: 'sent',
    })

    // Add placeholder assistant message
    const assistantMsg = chatStore.addMessage(sessionId, {
      role: 'assistant',
      content: '',
      status: 'streaming',
    })

    isStreaming.value = true
    abortController = new AbortController()

    try {
      // Build messages array from history:
      // - exclude the current empty streaming placeholder
      // - exclude system messages (server adds its own)
      // - exclude empty-content messages (stopped early / errors) — would fail server validation
      // - exclude error-status messages to keep context clean
      const history = chatStore.activeMessages
        .filter((m) => m.status !== 'streaming' || m.id !== assistantMsg.id)
        .filter((m) => m.role !== 'system')
        .filter((m) => m.content.trim().length > 0)
        .filter((m) => m.status !== 'error')
        .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }))

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history,
          sessionId,
        }),
        signal: abortController.signal,
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err?.statusMessage ?? `HTTP ${response.status}`)
      }

      if (!response.body) {
        throw new Error('No response body')
      }

      // ── Stream parsing ────────────────────────────────────
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''
      let citations: string[] = []

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const text = decoder.decode(value, { stream: true })
        const lines = text.split('\n')

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const jsonStr = line.slice(6).trim()
          if (!jsonStr) continue

          let chunk: StreamChunk
          try {
            chunk = JSON.parse(jsonStr)
          } catch {
            continue
          }

          if (chunk.type === 'delta' && chunk.content) {
            accumulated += chunk.content

            // Extract citations like [KB:Shipping]
            const citationMatches = [
              ...accumulated.matchAll(/\[KB:([^\]]+)\]/g),
            ]
            citations = [...new Set(citationMatches.map((m) => m[1]).filter((s): s is string => !!s))]

            chatStore.updateMessage(sessionId, assistantMsg.id, {
              content: accumulated,
              citations,
              status: 'streaming',
            })
          } else if (chunk.type === 'done') {
            chatStore.updateMessage(sessionId, assistantMsg.id, {
              content: accumulated,
              citations,
              status: 'complete',
            })
            // Check if escalation should be shown after AI responds
            if (escalationExcerpt.value) {
              await nextTick()
              showTicketModal.value = true
              escalationExcerpt.value = ''
            }
          } else if (chunk.type === 'error') {
            throw new Error(chunk.error ?? 'Streaming error')
          }
        }
      }

      // Finalize if done wasn't received
      if (
        chatStore.activeMessages.find((m) => m.id === assistantMsg.id)
          ?.status === 'streaming'
      ) {
        chatStore.updateMessage(sessionId, assistantMsg.id, {
          content: accumulated,
          citations,
          status: 'complete',
        })
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        // User stopped streaming
        const currentContent =
          chatStore.activeMessages.find((m) => m.id === assistantMsg.id)
            ?.content ?? ''
        chatStore.updateMessage(sessionId, assistantMsg.id, {
          content: currentContent || '*(generation stopped)*',
          status: 'stopped',
        })
      } else {
        const message = err instanceof Error ? err.message : 'Unknown error'
        error.value = message
        chatStore.updateMessage(sessionId, assistantMsg.id, {
          content: `⚠️ Error: ${message}`,
          status: 'error',
          error: message,
        })
      }
    } finally {
      isStreaming.value = false
      abortController = null
    }
  }

  // ── Stop generating ───────────────────────────────────────

  function stopGenerating(): void {
    abortController?.abort()
  }

  // ── Regenerate last response ──────────────────────────────

  async function regenerate(): Promise<void> {
    const sessionId = chatStore.activeSessionId
    if (!sessionId || isStreaming.value) return

    const messages = chatStore.activeMessages
    // Find the last user message
    const lastUserMsg = [...messages]
      .reverse()
      .find((m) => m.role === 'user')

    if (!lastUserMsg) return

    // Remove last assistant message
    chatStore.removeLastAssistantMessage(sessionId)

    // Re-send (note: message is already in history, so we don't add it again)
    // We re-create the user message text and send
    await sendMessage(lastUserMsg.content)
  }

  // ── Copy message to clipboard ─────────────────────────────

  async function copyMessage(content: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(content)
      return true
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea')
      textarea.value = content
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(textarea)
      return ok
    }
  }

  // ── Export session as JSON ────────────────────────────────

  function exportSession(): void {
    const session = chatStore.activeSession
    if (!session) return
    const json = JSON.stringify(session, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${session.title.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return {
    isStreaming: readonly(isStreaming),
    error: readonly(error),
    showTicketModal,
    escalationExcerpt: readonly(escalationExcerpt),
    sendMessage,
    stopGenerating,
    regenerate,
    copyMessage,
    exportSession,
    shouldEscalate,
  }
}
