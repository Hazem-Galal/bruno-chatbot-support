<script setup lang="ts">
import { X, Ticket as TicketIcon, CheckCircle, Loader2 } from 'lucide-vue-next'
import { useChatStore } from '~/stores/chat'
import type { Ticket, TicketCategory, TicketPriority } from '~/types'

const props = defineProps<{
  excerpt?: string
  sessionId?: string
}>()

const emit = defineEmits<{
  close: []
  created: [ticket: Ticket]
}>()

const chatStore = useChatStore()

// ── Form state ────────────────────────────────────────────────
const form = reactive({
  name: '',
  email: '',
  category: 'general' as TicketCategory,
  priority: 'medium' as TicketPriority,
  subject: '',
  summary: '',
})

const loading = ref(false)
const submitted = ref(false)
const createdTicket = ref<Ticket | null>(null)
const error = ref<string | null>(null)

const categories: { value: TicketCategory; label: string }[] = [
  { value: 'general', label: 'General Inquiry' },
  { value: 'billing', label: 'Billing' },
  { value: 'technical', label: 'Technical Support' },
  { value: 'shipping', label: 'Shipping' },
  { value: 'returns', label: 'Returns & Refunds' },
  { value: 'account', label: 'Account' },
]

const priorities: { value: TicketPriority; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: 'text-[var(--color-success)]' },
  { value: 'medium', label: 'Medium', color: 'text-[var(--color-warning)]' },
  { value: 'high', label: 'High', color: 'text-[var(--color-danger)]' },
  { value: 'urgent', label: 'Urgent', color: 'text-[var(--color-danger)]' },
]

// ── Focus trap ────────────────────────────────────────────────
const modalRef = ref<HTMLElement | null>(null)

onMounted(() => {
  nextTick(() => {
    const firstInput = modalRef.value?.querySelector('input, select, textarea')
    ;(firstInput as HTMLElement | null)?.focus()
  })
})

// Escape key to close
useEventListener('keydown', (e: KeyboardEvent) => {
  if (e.key === 'Escape') emit('close')
})

// ── Submit ────────────────────────────────────────────────────
async function submit() {
  error.value = null

  if (!form.subject.trim() || form.subject.length < 5) {
    error.value = 'Please enter a subject (min 5 characters).'
    return
  }
  if (!form.summary.trim() || form.summary.length < 10) {
    error.value = 'Please provide a summary (min 10 characters).'
    return
  }

  loading.value = true
  try {
    const response = await $fetch<{ ticket: Ticket }>('/api/ticket', {
      method: 'POST',
      body: {
        name: form.name || undefined,
        email: form.email || undefined,
        category: form.category,
        priority: form.priority,
        subject: form.subject.trim(),
        summary: form.summary.trim(),
        excerpt: props.excerpt?.slice(0, 300) ?? '',
        sessionId: props.sessionId,
      },
    })

    createdTicket.value = response.ticket
    chatStore.addTicket(response.ticket)
    submitted.value = true
    emit('created', response.ticket)
  } catch (err: unknown) {
    const e = err as { data?: { statusMessage?: string }; message?: string }
    error.value =
      e?.data?.statusMessage ??
      e?.message ??
      'Failed to create ticket. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <!-- Overlay -->
  <Teleport to="body">
    <div
      class="modal-overlay animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-modal-title"
      @click.self="emit('close')"
    >
      <div
        ref="modalRef"
        class="modal-panel animate-slide-up"
      >
        <!-- Header -->
        <div class="flex items-center gap-3 p-6 border-b border-[var(--color-border)]">
          <div class="flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--color-primary-muted)]">
            <TicketIcon :size="18" class="text-[var(--color-primary)]" />
          </div>
          <div class="flex-1">
            <h2 id="ticket-modal-title" class="font-semibold text-[var(--color-text-strong)] text-base">
              Create Support Ticket
            </h2>
            <p class="text-xs text-[var(--color-text-muted)] mt-0.5">
              Our team will respond within 24 hours
            </p>
          </div>
          <button
            class="btn-ghost p-2 rounded-lg"
            aria-label="Close modal"
            @click="emit('close')"
          >
            <X :size="18" />
          </button>
        </div>

        <!-- Success state -->
        <div v-if="submitted && createdTicket" class="p-8 text-center">
          <div class="flex items-center justify-center w-16 h-16 rounded-full bg-[var(--color-success-muted)] mx-auto mb-4">
            <CheckCircle :size="32" class="text-[var(--color-success)]" />
          </div>
          <h3 class="font-semibold text-[var(--color-text-strong)] text-lg mb-2">
            Ticket Created!
          </h3>
          <p class="text-[var(--color-text-muted)] text-sm mb-4">
            Your ticket has been submitted and our support team will be in touch.
          </p>
          <div class="inline-flex items-center gap-2 bg-[var(--color-surface-raised)] border border-[var(--color-border)] rounded-xl px-4 py-2 text-sm font-mono font-medium text-[var(--color-text-strong)]">
            <TicketIcon :size="14" class="text-[var(--color-primary)]" />
            {{ createdTicket.id }}
          </div>
          <div class="mt-6">
            <button
              class="btn-primary px-5 py-2.5 text-sm"
              @click="emit('close')"
            >
              Done
            </button>
          </div>
        </div>

        <!-- Form -->
        <div v-else class="p-6 space-y-4">
          <!-- Name & Email row -->
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-[var(--color-text-muted)] mb-1.5 uppercase tracking-wider">
                Name <span class="text-[var(--color-text-disabled)] font-normal normal-case">(optional)</span>
              </label>
              <input
                v-model="form.name"
                type="text"
                placeholder="Your name"
                maxlength="100"
                class="w-full px-3 py-2 rounded-lg text-sm bg-[var(--color-input-bg)] border border-[var(--color-border)] text-[var(--color-text-strong)] placeholder-[var(--color-text-disabled)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-border-focus)] focus:outline-none transition-all"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[var(--color-text-muted)] mb-1.5 uppercase tracking-wider">
                Email <span class="text-[var(--color-text-disabled)] font-normal normal-case">(optional)</span>
              </label>
              <input
                v-model="form.email"
                type="email"
                placeholder="you@example.com"
                class="w-full px-3 py-2 rounded-lg text-sm bg-[var(--color-input-bg)] border border-[var(--color-border)] text-[var(--color-text-strong)] placeholder-[var(--color-text-disabled)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-border-focus)] focus:outline-none transition-all"
              />
            </div>
          </div>

          <!-- Category -->
          <div>
            <label class="block text-xs font-semibold text-[var(--color-text-muted)] mb-1.5 uppercase tracking-wider">
              Category
            </label>
            <select
              v-model="form.category"
              class="w-full px-3 py-2 rounded-lg text-sm bg-[var(--color-input-bg)] border border-[var(--color-border)] text-[var(--color-text-strong)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-border-focus)] focus:outline-none transition-all appearance-none"
            >
              <option v-for="c in categories" :key="c.value" :value="c.value">
                {{ c.label }}
              </option>
            </select>
          </div>

          <!-- Priority -->
          <div>
            <label class="block text-xs font-semibold text-[var(--color-text-muted)] mb-1.5 uppercase tracking-wider">
              Priority
            </label>
            <div class="flex gap-2">
              <button
                v-for="p in priorities"
                :key="p.value"
                class="flex-1 py-2 rounded-lg text-xs font-semibold border transition-all"
                :class="{
                  'border-[var(--color-primary)] bg-[var(--color-primary-muted)] text-[var(--color-text-strong)]': form.priority === p.value,
                  'border-[var(--color-border)] bg-[var(--color-surface-raised)] text-[var(--color-text-muted)] hover:border-[var(--color-border-strong)]': form.priority !== p.value,
                }"
                @click="form.priority = p.value"
              >
                <span :class="p.color">{{ p.label }}</span>
              </button>
            </div>
          </div>

          <!-- Subject -->
          <div>
            <label class="block text-xs font-semibold text-[var(--color-text-muted)] mb-1.5 uppercase tracking-wider">
              Subject
            </label>
            <input
              v-model="form.subject"
              type="text"
              placeholder="Brief description of your issue"
              maxlength="120"
              class="w-full px-3 py-2 rounded-lg text-sm bg-[var(--color-input-bg)] border border-[var(--color-border)] text-[var(--color-text-strong)] placeholder-[var(--color-text-disabled)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-border-focus)] focus:outline-none transition-all"
            />
          </div>

          <!-- Summary -->
          <div>
            <label class="block text-xs font-semibold text-[var(--color-text-muted)] mb-1.5 uppercase tracking-wider">
              Summary
            </label>
            <textarea
              v-model="form.summary"
              placeholder="Describe your issue in detail..."
              rows="3"
              maxlength="1000"
              class="w-full px-3 py-2 rounded-lg text-sm bg-[var(--color-input-bg)] border border-[var(--color-border)] text-[var(--color-text-strong)] placeholder-[var(--color-text-disabled)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-border-focus)] focus:outline-none transition-all resize-none"
            />
          </div>

          <!-- Context excerpt -->
          <div v-if="excerpt" class="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-3">
            <p class="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-1.5">
              Context from conversation
            </p>
            <p class="text-xs text-[var(--color-text)] line-clamp-2 italic">
              "{{ excerpt }}"
            </p>
          </div>

          <!-- Error -->
          <div v-if="error" class="flex items-start gap-2 bg-[var(--color-danger-muted)] border border-[var(--color-danger)] rounded-lg p-3">
            <p class="text-xs text-[var(--color-danger-foreground)]">{{ error }}</p>
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-3 pt-1">
            <button
              class="btn-ghost flex-1 py-2.5 text-sm font-medium"
              @click="emit('close')"
            >
              Cancel
            </button>
            <button
              class="btn-primary flex-1 py-2.5 text-sm flex items-center justify-center gap-2"
              :disabled="loading"
              @click="submit"
            >
              <Loader2 v-if="loading" :size="14" class="animate-spin" />
              {{ loading ? 'Creating…' : 'Create Ticket' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
