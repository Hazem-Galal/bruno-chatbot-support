<template>
  <!-- Fixed full-screen background image (hidden on mobile to save space) -->
  <img
    src="/bg.svg"
    aria-hidden="true"
    class="hidden sm:block"
    style="position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;"
  />

  <!-- Page content -->
  <div class="font-sans relative z-10 flex flex-col sm:items-center sm:justify-center min-h-screen sm:p-4">

    <!-- Card: full-screen on mobile, centered & capped on desktop -->
    <div class="
      w-full flex-1 flex flex-col
      sm:flex-none sm:rounded-2xl sm:shadow-2xl sm:max-w-[560px]
      relative
    ">
      <!-- Card shadow/depth indicator (desktop only) -->
      <div class="hidden sm:block absolute left-2.5 right-2.5 top-2 h-full bg-slate-100 border border-slate-200 rounded-2xl -z-10" />

      <div class="bg-white sm:border sm:border-slate-200 flex flex-col flex-1 sm:flex-none sm:rounded-2xl overflow-hidden">

        <!-- ══════════════════════════════════════════════════ -->
        <!-- START SCREEN -->
        <!-- ══════════════════════════════════════════════════ -->
        <section v-if="screen === 'start'" class="flex flex-col items-center gap-5 p-6 sm:p-5">
          <img src="/bruno.svg" class="w-20 h-20 sm:w-24 sm:h-24 rounded-full shadow-md" alt="Bruno avatar" />
          <h1 class="text-center font-bold text-xl sm:text-2xl text-slate-800 leading-tight">
            Bruno's Customer Support
          </h1>
          <p class="text-slate-500 text-sm text-center -mt-2">
            Hi! I'm Bruno, your AI assistant. Let me know how I can help you today.
          </p>
          <form class="flex flex-col gap-3 w-full" @submit.prevent="startNewChat">
            <input
              v-model="startName"
              type="text"
              placeholder="Your name (optional)"
              autocomplete="name"
              class="w-full p-3 text-sm border border-slate-300/70 shadow-sm rounded-xl placeholder:text-slate-400
                     focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-sky-400 transition"
            />
            <small class="text-slate-500 italic text-xs px-1">
              Providing your name helps Bruno personalise the conversation.
            </small>
            <button
              type="submit"
              class="w-full bg-blue-950 text-slate-200 font-semibold py-3 px-4 rounded-xl
                     hover:bg-blue-900 active:scale-[0.98] transition text-sm"
            >
              Start a New Chat
            </button>
            <button
              v-if="hasPreviousSessions"
              type="button"
              class="w-full bg-slate-100 text-slate-600 font-semibold py-3 px-4 rounded-xl
                     hover:bg-slate-200 active:scale-[0.98] transition text-sm"
              @click="continuePreviousChat"
            >
              Continue Previous Chat
            </button>
          </form>
        </section>

        <!-- ══════════════════════════════════════════════════ -->
        <!-- CHAT SCREEN -->
        <!-- ══════════════════════════════════════════════════ -->
        <section v-else-if="screen === 'chat'" class="flex flex-col flex-1 sm:flex-none">

          <!-- Agent header -->
          <div class="flex items-center gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/80 sm:bg-white">
            <div class="w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden border-2 border-slate-200 flex-shrink-0">
              <img src="/bruno.svg" class="w-full h-full object-cover" alt="Bruno" />
            </div>
            <div class="min-w-0">
              <div class="font-semibold text-slate-800 text-sm leading-tight truncate">Bruno</div>
              <div class="text-slate-500 text-xs mt-0.5 truncate">
                {{ isStreaming ? 'Typing…' : 'Customer Support Agent' }}
              </div>
            </div>
            <!-- Online indicator -->
            <span class="ml-auto flex items-center gap-1.5 text-xs text-emerald-600 font-medium flex-shrink-0">
              <span class="w-2 h-2 bg-emerald-500 rounded-full inline-block animate-pulse" />
              Online
            </span>
            <!-- New chat button -->
            <button
              class="ml-2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition flex-shrink-0"
              title="New chat"
              @click="screen = 'start'"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>

          <!-- Messages list -->
          <div
            ref="messagesEl"
            class="flex flex-col gap-3 py-4 px-3 overflow-y-auto flex-1 sm:flex-none sm:max-h-[320px] min-h-[200px]"
          >
            <!-- Welcome message when no messages -->
            <div v-if="!activeMessages.length" class="flex items-end gap-2">
              <img class="w-8 h-8 rounded-full border border-slate-200 flex-shrink-0" src="/bruno.svg" alt="Bruno" />
              <div class="max-w-[75%] flex flex-col gap-1 bg-slate-100 border border-slate-200/80 px-4 py-3 rounded-2xl rounded-bl-sm text-sm text-slate-700">
                Hey{{ userName ? ', ' + userName : '' }}! 👋 I'm Bruno, here to help with any questions you have.
                What can I assist you with today?
              </div>
            </div>

            <!-- Real messages -->
            <template v-for="msg in activeMessages" :key="msg.id">
              <!-- Assistant message -->
              <div v-if="msg.role === 'assistant'" class="flex items-end gap-2 group">
                <img class="w-8 h-8 rounded-full border border-slate-200 flex-shrink-0" src="/bruno.svg" alt="Bruno" />
                <div class="max-w-[75%] flex flex-col gap-1">
                  <div
                    class="bg-slate-100 border border-slate-200/80 px-4 py-3 rounded-2xl rounded-bl-sm text-sm text-slate-700 leading-relaxed"
                    :class="{ 'animate-pulse': msg.status === 'streaming' && !msg.content }"
                  >
                    <!-- Typing dots when streaming with no content yet -->
                    <span v-if="msg.status === 'streaming' && !msg.content" class="flex gap-1 items-center py-1">
                      <span class="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style="animation-delay:0ms" />
                      <span class="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style="animation-delay:150ms" />
                      <span class="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style="animation-delay:300ms" />
                    </span>
                    <!-- Markdown content -->
                    <div
                      v-else
                      class="md-body"
                      v-html="renderMarkdown(msg.content)"
                    />
                  </div>
                  <!-- Citations -->
                  <div v-if="msg.citations?.length" class="flex flex-wrap gap-1 px-1">
                    <span
                      v-for="cite in msg.citations"
                      :key="cite"
                      class="text-[10px] bg-sky-50 text-sky-600 border border-sky-200 px-2 py-0.5 rounded-full"
                    >📎 {{ cite }}</span>
                  </div>
                  <!-- Message actions (copy, regenerate) -->
                  <div v-if="msg.status === 'complete' || msg.status === 'stopped'" class="flex gap-1 px-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      class="text-[10px] text-slate-400 hover:text-slate-600 flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-slate-100 transition"
                      @click="handleCopy(msg.content)"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1z"/>
                        <path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0z"/>
                      </svg>
                      {{ copiedId === msg.id ? 'Copied!' : 'Copy' }}
                    </button>
                    <button
                      class="text-[10px] text-slate-400 hover:text-slate-600 flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-slate-100 transition"
                      @click="handleRegenerate"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" fill="currentColor" viewBox="0 0 16 16">
                        <path fill-rule="evenodd" d="M8 3a5 5 0 1 0 4.546 2.914.5.5 0 0 1 .908-.417A6 6 0 1 1 8 2z"/>
                        <path d="M8 4.466V.534a.25.25 0 0 1 .41-.192l2.36 1.966c.12.1.12.284 0 .384L8.41 4.658A.25.25 0 0 1 8 4.466"/>
                      </svg>
                      Regenerate
                    </button>
                  </div>
                  <span class="text-[10px] text-slate-400 px-1">{{ formatTime(msg.createdAt) }}</span>
                </div>
              </div>

              <!-- User message -->
              <div v-else-if="msg.role === 'user'" class="flex flex-row-reverse items-end gap-2">
                <div class="w-8 h-8 rounded-full border border-slate-200 flex-shrink-0 flex items-center justify-center text-xs font-bold text-white bg-gradient-to-br from-sky-500 to-emerald-500 uppercase flex-shrink-0">
                  {{ userInitials }}
                </div>
                <div class="max-w-[75%] flex flex-col gap-1 items-end">
                  <div class="bg-gradient-to-br from-sky-500 to-emerald-500 px-4 py-3 rounded-2xl rounded-br-sm text-sm text-white leading-relaxed">
                    {{ msg.content }}
                  </div>
                  <span class="text-[10px] text-slate-400 px-1">{{ formatTime(msg.createdAt) }}</span>
                </div>
              </div>
            </template>

            <!-- Scroll anchor -->
            <div ref="messagesEndEl" />
          </div>

          <!-- Stop button when streaming -->
          <div v-if="isStreaming" class="flex justify-center pb-2">
            <button
              class="flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border border-red-200 text-red-500 bg-red-50 hover:bg-red-100 active:scale-95 transition"
              @click="stopGenerating"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" fill="currentColor" viewBox="0 0 16 16">
                <path d="M5 3.5h6A1.5 1.5 0 0 1 12.5 5v6a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 11V5A1.5 1.5 0 0 1 5 3.5"/>
              </svg>
              Stop generating
            </button>
          </div>

          <!-- Error banner -->
          <div v-if="chatError" class="mx-3 mb-2 px-3 py-2 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600">
            ⚠️ {{ chatError }}
          </div>

          <!-- Composer — sticky at bottom on mobile -->
          <div class="sticky bottom-0 border-t border-slate-200 bg-white px-3 py-3 sm:relative">
            <form class="flex items-end gap-2" @submit.prevent="handleSend">
              <textarea
                ref="composerEl"
                v-model="input"
                rows="1"
                placeholder="Type a message…"
                :disabled="isStreaming"
                class="flex-1 resize-none p-3 text-sm border border-slate-300/70 rounded-2xl shadow-sm
                       placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400
                       focus:border-sky-400 transition max-h-32 leading-relaxed disabled:opacity-50"
                @keydown.enter.exact.prevent="handleSend"
                @input="autoGrow"
              />
              <button
                type="submit"
                :disabled="isStreaming || !input.trim()"
                class="flex-shrink-0 w-11 h-11 flex items-center justify-center
                       bg-gradient-to-br from-sky-500 to-emerald-500 rounded-full text-white
                       hover:opacity-90 active:scale-95 transition shadow-md disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                  <path d="M15.854.146a.5.5 0 0 1 .11.54l-5.819 14.547a.75.75 0 0 1-1.329.124l-3.178-4.995L.643 7.184a.75.75 0 0 1 .124-1.33L15.314.037a.5.5 0 0 1 .54.11ZM6.636 10.07l2.761 4.338L14.13 2.576zm6.787-8.201L1.591 6.602l4.339 2.76z"/>
                </svg>
              </button>
            </form>
            <p class="text-[10px] text-slate-400 text-center mt-2">
              Bruno can make mistakes. Verify important information.
            </p>
          </div>

        </section>
      </div>
    </div>
  </div>

  <!-- Ticket Modal -->
  <TicketModal
    v-if="showTicketModal"
    :excerpt="escalationExcerpt"
    :session-id="chatStore.activeSessionId ?? undefined"
    @close="closeTicketModal"
    @created="closeTicketModal"
  />
</template>

<script setup lang="ts">
import MarkdownIt from 'markdown-it'
import { useChatStore } from '~/stores/chat'
import { useChat } from '~/composables/useChat'

// ── Markdown renderer ─────────────────────────────────────────
const md = new MarkdownIt({ html: false, linkify: true, typographer: true })
function renderMarkdown(content: string): string {
  return md.render(content || '')
}

// ── Store & composable ────────────────────────────────────────
const chatStore = useChatStore()
const {
  isStreaming,
  error: chatError,
  showTicketModal,
  escalationExcerpt,
  sendMessage,
  stopGenerating,
  regenerate,
  copyMessage,
} = useChat()

// ── Screen state ──────────────────────────────────────────────
type Screen = 'start' | 'chat'
const screen = ref<Screen>('start')

// ── User identity ─────────────────────────────────────────────
const startName = ref('')
const userName = ref('')

const userInitials = computed(() => {
  const name = userName.value.trim()
  if (!name) return 'ME'
  const parts = name.split(' ')
  if (parts.length >= 2) {
    const first = parts[0]?.[0] ?? ''
    const last = parts[parts.length - 1]?.[0] ?? ''
    return (first + last).toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
})

// ── Sessions ──────────────────────────────────────────────────
// In Pinia composition stores, refs are auto-unwrapped on the store instance
const hasPreviousSessions = computed(() => chatStore.sessions.length > 0)
const activeMessages = computed(() => chatStore.activeMessages)

function startNewChat(): void {
  userName.value = startName.value.trim()
  chatStore.createSession(userName.value ? `Chat with ${userName.value}` : 'New Conversation')
  screen.value = 'chat'
  nextTick(() => composerEl.value?.focus())
}

function continuePreviousChat(): void {
  // Resume the most recent session
  const mostRecent = chatStore.sortedSessions[0]
  if (mostRecent) {
    chatStore.setActiveSession(mostRecent.id)
    screen.value = 'chat'
    nextTick(() => scrollToBottom())
  }
}

// ── Input ─────────────────────────────────────────────────────
const input = ref('')
const composerEl = ref<HTMLTextAreaElement | null>(null)
const messagesEl = ref<HTMLDivElement | null>(null)
const messagesEndEl = ref<HTMLDivElement | null>(null)

async function handleSend(): Promise<void> {
  const text = input.value.trim()
  if (!text || isStreaming.value) return
  input.value = ''
  nextTick(() => {
    if (composerEl.value) {
      composerEl.value.style.height = 'auto'
    }
  })
  await sendMessage(text)
}

function autoGrow(): void {
  const el = composerEl.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 128)}px`
}

// ── Auto-scroll ───────────────────────────────────────────────
function scrollToBottom(): void {
  messagesEndEl.value?.scrollIntoView({ behavior: 'smooth' })
}

watch(activeMessages, () => {
  nextTick(() => scrollToBottom())
}, { deep: true })

// ── Copy ──────────────────────────────────────────────────────
const copiedId = ref<string | null>(null)

async function handleCopy(content: string): Promise<void> {
  const msg = chatStore.activeMessages.find((m) => m.content === content)
  const ok = await copyMessage(content)
  if (ok && msg) {
    copiedId.value = msg.id
    setTimeout(() => { copiedId.value = null }, 2000)
  }
}

// ── Regenerate ────────────────────────────────────────────────
async function handleRegenerate(): Promise<void> {
  await regenerate()
}

// ── Ticket modal ──────────────────────────────────────────────
function closeTicketModal(): void {
  showTicketModal.value = false
}

// ── Time formatter ────────────────────────────────────────────
function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
</script>

<!-- md-body styles are in assets/css/main.css (global) so they apply inside v-html -->
