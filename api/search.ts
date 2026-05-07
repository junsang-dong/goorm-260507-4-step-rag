import type { VercelRequest, VercelResponse } from '@vercel/node'
import { runSearch } from '../lib/rag/searchService'

function getBody(req: VercelRequest): unknown {
  if (req.body == null) return {}
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body)
    } catch {
      return {}
    }
  }
  return req.body
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'POST만 허용됩니다.' })
    return
  }
  try {
    const result = await runSearch(getBody(req) as Parameters<typeof runSearch>[0])
    res.status(200).json(result)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    const code = msg.includes('OPENAI_API_KEY') ? 503 : 400
    res.status(code).json({ error: msg })
  }
}
