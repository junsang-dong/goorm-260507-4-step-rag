import OpenAI from 'openai'
import type { EmbedRequestBody, EmbedResponseBody, VectorItem } from './types'

const MODEL = 'text-embedding-3-small'

const BATCH = 48

export async function runEmbed(body: EmbedRequestBody): Promise<EmbedResponseBody> {
  const key = process.env.OPENAI_API_KEY
  if (!key) {
    throw new Error('OPENAI_API_KEY가 설정되지 않았습니다.')
  }
  if (!body.chunks?.length) {
    throw new Error('임베딩할 청크가 없습니다.')
  }

  const openai = new OpenAI({ apiKey: key })
  const started = performance.now()
  const vectors: VectorItem[] = []

  for (let i = 0; i < body.chunks.length; i += BATCH) {
    const batch = body.chunks.slice(i, i + BATCH)
    const res = await openai.embeddings.create({
      model: MODEL,
      input: batch.map((c) => c.text),
    })
    const rows = [...res.data].sort((a, b) => a.index - b.index)
    for (let j = 0; j < batch.length; j++) {
      const row = rows[j]
      const ch = batch[j]!
      if (!row) throw new Error('임베딩 응답이 불완전합니다.')
      vectors.push({
        id: ch.id,
        text: ch.text,
        embedding: row.embedding,
      })
    }
  }

  const durationMs = Math.round(performance.now() - started)
  const dimension = vectors[0]?.embedding.length ?? 0

  return {
    model: MODEL,
    dimension,
    durationMs,
    vectors,
  }
}
