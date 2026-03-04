import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// ─────────────────────────────────────────────────────────────
//  Knowledge Base loader + retrieval (MVP RAG-lite)
//  Reads knowledge.md once at module load, splits into sections
//  by ## headings, then ranks by keyword overlap.
// ─────────────────────────────────────────────────────────────

interface KBSection {
  slug: string
  title: string
  body: string
}

// Load and parse the KB file once at startup
let _sections: KBSection[] = []

function loadKB(): KBSection[] {
  if (_sections.length > 0) return _sections

  // Resolve relative to project root (where Nitro runs)
  const kbPath = resolve(process.cwd(), 'data', 'knowledge.md')
  let raw: string

  try {
    raw = readFileSync(kbPath, 'utf-8')
  } catch {
    console.warn('[KB] knowledge.md not found at', kbPath)
    return []
  }

  // Split on `## ` headings (H2 level)
  const parts = raw.split(/\n(?=## )/)
  _sections = parts
    .map((part) => {
      const lines = part.trim().split('\n')
      const headingLine = lines.find((l) => l.startsWith('## '))
      if (!headingLine) return null

      const title = headingLine.replace(/^##\s+/, '').trim()
      const slug = title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
      const body = lines
        .filter((l) => !l.startsWith('## '))
        .join('\n')
        .trim()

      return { slug, title, body }
    })
    .filter((s): s is KBSection => s !== null)

  return _sections
}

// Simple TF-style keyword scoring
function scoreSection(section: KBSection, query: string): number {
  const queryTokens = tokenize(query)
  const bodyTokens = tokenize(section.title + ' ' + section.body)

  let score = 0
  for (const qt of queryTokens) {
    if (qt.length < 3) continue
    const count = bodyTokens.filter((t) => t.includes(qt)).length
    score += count > 0 ? 1 + Math.log(count + 1) : 0
    // Bonus if query token appears in the section title
    if (section.title.toLowerCase().includes(qt)) {
      score += 3
    }
  }
  return score
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

/**
 * Retrieve the top N most relevant KB sections for a given query.
 * Returns sections with score > 0, sorted descending by score.
 */
export function retrieveKB(query: string, topN = 3): KBSection[] {
  const sections = loadKB()
  if (sections.length === 0) return []

  const scored = sections
    .map((s) => ({ ...s, score: scoreSection(s, query) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topN)

  return scored
}

/**
 * Format KB snippets into a context block for the system prompt.
 * Each section is cited with its slug: [KB:SectionTitle]
 */
export function formatKBContext(sections: KBSection[]): string {
  if (sections.length === 0) return ''

  const blocks = sections.map(
    (s) =>
      `[KB:${s.title}]\n${s.body.slice(0, 800)}${s.body.length > 800 ? '\n...(truncated)' : ''}`,
  )

  return (
    `\n\nRelevant knowledge base sections:\n---\n` +
    blocks.join('\n---\n') +
    '\n---'
  )
}
