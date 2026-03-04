// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // Chat app is fully client-side (uses localStorage, streaming fetch)
  // Disabling SSR avoids hydration mismatches with useLocalStorage
  ssr: false,

  // Registered Nuxt modules
  modules: ['@pinia/nuxt', '@nuxtjs/tailwindcss'],

  // Global CSS
  css: ['~/assets/css/main.css'],

  // Tailwind CSS module config
  tailwindcss: {
    configPath: 'tailwind.config.ts',
    exposeConfig: false,
  },

  // Server-only runtime config (never sent to client)
  runtimeConfig: {
    openaiApiKey: process.env.OPENAI_API_KEY ?? '',
    openaiModel: process.env.OPENAI_MODEL ?? 'gpt-4-turbo',
    // Public config (available client-side)
    public: {},
  },

  // Nitro configuration
  nitro: {
    // Make knowledge.md available as a server asset
    serverAssets: [
      {
        baseName: 'data',
        dir: './data',
      },
    ],
  },

  // App head
  app: {
    head: {
      title: 'Bruno-chatbot Support',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'Bruno-chatbot Customer Support — AI-powered help desk',
        },
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        {
          rel: 'preconnect',
          href: 'https://fonts.googleapis.com',
        },
        {
          rel: 'preconnect',
          href: 'https://fonts.gstatic.com',
          crossorigin: '',
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
        },
      ],
    },
  },

  // TypeScript config
  typescript: {
    strict: true,
    shim: false,
  },
})
