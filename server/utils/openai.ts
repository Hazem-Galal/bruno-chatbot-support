import OpenAI from 'openai'

// ─────────────────────────────────────────────────────────────
//  OpenAI singleton — server-side only.
//  The API key is read from runtimeConfig and is NEVER exposed
//  to the client bundle.
// ─────────────────────────────────────────────────────────────

let _openai: OpenAI | null = null

export function getOpenAI(): OpenAI {
  if (_openai) return _openai

  const config = useRuntimeConfig()
  const apiKey = config.openaiApiKey

  if (!apiKey || apiKey.trim() === '') {
    throw createError({
      statusCode: 500,
      statusMessage: 'OPENAI_API_KEY is not configured on the server.',
    })
  }

  _openai = new OpenAI({ apiKey })
  return _openai
}

export function getModel(): string {
  const config = useRuntimeConfig()
  return (config.openaiModel as string | undefined) ?? 'gpt-4-turbo'
}
