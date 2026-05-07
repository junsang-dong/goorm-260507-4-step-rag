import OpenAI from 'openai'
import { cosineSimilarity } from './cosine'
import type {
  SearchRequestBody,
  SearchResponseBody,
  SearchResultItem,
} from './types'

const MODEL = 'text-embedding-3-small'

export async function runSearch(body: SearchRequestBody): Promise<SearchResponseBody> {
  const key = process.env.OPENAI_API_KEY
  if (!key) {
    throw new Error('OPENAI_API_KEY가 설정되지 않았습니다.')
  }
  if (!body.query?.trim()) {
    throw new Error('검색 질의가 필요합니다.')
  }
  if (!body.vectors?.length) {
    throw new Error('벡터 목록이 비어 있습니다. 먼저 임베딩을 생성하세요.')
  }

  const openai = new OpenAI({ apiKey: key })
  const t0 = performance.now()
  const qEmb = await openai.embeddings.create({
    model: MODEL,
    input: body.query.trim(),
  })
  const queryEmbeddingMs = Math.round(performance.now() - t0)
  const q = qEmb.data[0]?.embedding
  if (!q) throw new Error('질의 임베딩을 생성하지 못했습니다.')

  const topK = Math.max(1, Math.min(body.topK ?? 5, body.vectors.length))
  const scored: SearchResultItem[] = body.vectors.map((v) => ({
    id: v.id,
    text: v.text,
    similarity: cosineSimilarity(q, v.embedding),
  }))

  scored.sort((a, b) => b.similarity - a.similarity)

  return {
    queryEmbeddingMs,
    results: scored.slice(0, topK),
    model: MODEL,
  }
}
