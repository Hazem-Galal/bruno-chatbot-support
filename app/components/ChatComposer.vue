<script setup lang="ts">
import { Send, Square, Paperclip, RotateCcw } from 'lucide-vue-next'

const props = defineProps<{
  isStreaming: boolean
  disabled?: boolean
}>()

const emit = defineEmits<{
  send: [content: string]
  stop: []
  regenerate: []
  openTicket: []
}>()

const MAX_CHARS = 2000
const content = ref('')
const textareaRef = ref<HTMLTextAreaElement | null>(null)
const charCount = computed(() => content.value.length)
const isOverLimit = computed(() => charCount.value > MAX_CHARS)
const canSend = computed(
  () => content.value.trim().length > 0 && !isOverLimit.value && !props.isStreaming,
)

function autoResize() {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 144) + 'px'
}

function handleInput() {
  autoResize()
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    if (canSend.value) {
      handleSend()
    }
  }
}

function handleSend() {
  if (!canSend.value) return
  const text = content.value.trim()
  content.value = ''
  nextTick(() => {
    autoResize()
    textareaRef.value?.focus()
  })
  emit('send', text)
}

onMounted(() => {
  textareaRef.value?.focus()
})
</script>

<template>
  <div
    class="border-t border-[var(--color-topbar-border)] bg-[var(--color-composer-bg)] px-4 pt-3 pb-4"
    role="form"
    aria-label="Message composer"
  >
    <!-- Composer box -->
    <div
      class="flex items-end gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-input-bg)] px-3 py-2 transition-shadow duration-200 focus-within:border-[var(--color-primary)] focus-within:shadow-[0_0_0_3px_var(--color-border-focus)]"
    >
      <!-- Attachment placeholder -->
      <button
        class="btn-ghost p-1.5 rounded-lg flex-shrink-0 mb-0.5"
        aria-label="Attach file (coming soon)"
        tabindex="-1"
        :disabled="true"
        title="Attachments coming soon"
      >
        <Paperclip :size="16" class="text-[var(--color-text-disabled)]" />
      </button>

      <!-- Textarea -->
      <textarea
        ref="textareaRef"
        v-model="content"
        class="composer-textarea flex-1 bg-transparent border-none outline-none py-1 text-sm leading-relaxed text-[var(--color-text-strong)] placeholder-[var(--color-text-disabled)] resize-none focus:ring-0 focus:outline-none"
        placeholder="Ask a question or describe your issue…"
        :disabled="disabled"
        :aria-label="'Type your message'"
        :maxlength="MAX_CHARS + 100"
        rows="1"
        @input="handleInput"
        @keydown="handleKeydown"
      />

      <!-- Action buttons -->
      <div class="flex items-center gap-1 flex-shrink-0">
        <!-- Stop button (while streaming) -->
        <button
          v-if="isStreaming"
          class="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--color-danger)] text-white text-xs font-semibold hover:bg-[#dc2626] transition-colors"
          aria-label="Stop generating"
          @click="emit('stop')"
        >
          <Square :size="12" />
          Stop
        </button>

        <!-- Send button (when not streaming) -->
        <button
          v-else
          class="flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-150"
          :class="canSend ? 'btn-primary' : 'bg-[var(--color-border)] text-[var(--color-text-disabled)] cursor-not-allowed'"
          :disabled="!canSend"
          aria-label="Send message"
          @click="handleSend"
        >
          <Send :size="16" />
        </button>
      </div>
    </div>

    <!-- Footer row: char counter + quick actions -->
    <div class="flex items-center justify-between mt-2 px-1">
      <div class="flex items-center gap-2">
        <!-- Regenerate -->
        <button
          class="btn-ghost flex items-center gap-1.5 px-2 py-1 text-xs rounded-lg"
          :disabled="isStreaming"
          aria-label="Regenerate last response"
          @click="emit('regenerate')"
        >
          <RotateCcw :size="11" />
          Regenerate
        </button>
        <!-- Escalate -->
        <button
          class="btn-ghost flex items-center gap-1.5 px-2 py-1 text-xs rounded-lg"
          :disabled="isStreaming"
          aria-label="Create support ticket"
          @click="emit('openTicket')"
        >
          🎫 Create Ticket
        </button>
      </div>

      <!-- Char counter -->
      <span
        class="text-xs tabular-nums"
        :class="{
          'text-[var(--color-text-disabled)]': charCount < MAX_CHARS * 0.85,
          'text-[var(--color-warning)]': charCount >= MAX_CHARS * 0.85 && !isOverLimit,
          'text-[var(--color-danger)] font-semibold': isOverLimit,
        }"
      >
        {{ charCount }}/{{ MAX_CHARS }}
      </span>
    </div>

    <!-- Helper text -->
    <p class="text-center text-[10px] text-[var(--color-text-disabled)] mt-2 leading-relaxed">
      Press <kbd class="px-1 py-0.5 rounded text-[9px] bg-[var(--color-surface-raised)] border border-[var(--color-border)] font-mono">Enter</kbd> to send,
      <kbd class="px-1 py-0.5 rounded text-[9px] bg-[var(--color-surface-raised)] border border-[var(--color-border)] font-mono">Shift+Enter</kbd> for newline
    </p>
  </div>
</template>
