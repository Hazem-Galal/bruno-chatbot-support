<script setup lang="ts">
import { Sun, Moon } from 'lucide-vue-next'
import { useTheme } from '~/composables/useTheme'
import type { ThemeTemplate } from '~/types'

const { template, colorMode, setTemplate, toggleColorMode } = useTheme()

const templates: { id: ThemeTemplate; label: string; color: string }[] = [
  { id: 'ocean', label: 'Ocean', color: '#0ea5e9' },
  { id: 'sunset', label: 'Sunset', color: '#a855f7' },
  { id: 'forest', label: 'Forest', color: '#10b981' },
]

const isOpen = ref(false)
const panelRef = ref<HTMLElement | null>(null)

onClickOutside(panelRef, () => {
  isOpen.value = false
})
</script>

<template>
  <div class="relative" ref="panelRef">
    <!-- Toggle button -->
    <button
      class="btn-ghost flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg"
      aria-label="Open theme settings"
      @click="isOpen = !isOpen"
    >
      <span
        class="theme-swatch inline-block !w-4 !h-4 border-0 shadow-none"
        :style="{ background: templates.find(t => t.id === template)?.color }"
      />
      <span class="hidden sm:inline text-[var(--color-text-muted)]">Theme</span>
      <component
        :is="colorMode === 'dark' ? Moon : Sun"
        :size="14"
        class="text-[var(--color-text-muted)]"
      />
    </button>

    <!-- Panel -->
    <Transition
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0 scale-95 translate-y-1"
      enter-to-class="opacity-100 scale-100 translate-y-0"
      leave-active-class="transition duration-100 ease-in"
      leave-from-class="opacity-100 scale-100 translate-y-0"
      leave-to-class="opacity-0 scale-95 translate-y-1"
    >
      <div
        v-if="isOpen"
        class="absolute right-0 top-full mt-2 w-52 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-overlay)] shadow-xl z-50 p-4 origin-top-right"
        role="dialog"
        aria-label="Theme settings"
      >
        <!-- Color mode toggle -->
        <div class="flex items-center justify-between mb-4">
          <span class="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
            Mode
          </span>
          <button
            class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            :class="colorMode === 'dark' ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border-strong)]'"
            role="switch"
            :aria-checked="colorMode === 'dark'"
            aria-label="Toggle dark mode"
            @click="toggleColorMode"
          >
            <span
              class="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform duration-200"
              :class="colorMode === 'dark' ? 'translate-x-6' : 'translate-x-1'"
            />
          </button>
        </div>

        <!-- Divider -->
        <div class="border-t border-[var(--color-border)] mb-4" />

        <!-- Template picker -->
        <div class="mb-1">
          <span class="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-3 block">
            Color Theme
          </span>
          <div class="flex flex-col gap-2">
            <button
              v-for="t in templates"
              :key="t.id"
              class="flex items-center gap-3 px-3 py-2 rounded-lg transition-colors duration-150 text-sm font-medium"
              :class="{
                'bg-[var(--color-primary-muted)] text-[var(--color-text-strong)]': template === t.id,
                'text-[var(--color-text)] hover:bg-[var(--color-surface-raised)]': template !== t.id,
              }"
              :aria-pressed="template === t.id"
              @click="setTemplate(t.id)"
            >
              <span
                class="w-4 h-4 rounded-full flex-shrink-0 ring-2 ring-offset-1 ring-offset-transparent"
                :style="{ background: t.color, '--tw-ring-color': template === t.id ? t.color : 'transparent' }"
              />
              {{ t.label }}
              <span v-if="template === t.id" class="ml-auto text-[var(--color-primary)] text-xs">✓</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
