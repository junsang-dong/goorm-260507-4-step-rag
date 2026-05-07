import OpenAI from 'openai'
import type { AnswerRequestBody, AnswerResponseBody } from './types'

const MODEL = 'gpt-4o-mini'

export async function runAnswer(body: AnswerRequestBody): Promise<AnswerResponseBody> {
  const key = process.env.OPENAI_API_KEY
  if (!key) throw new Error('OPENAI_API_KEY가 설정되지 않았습니다.')
  if (!body.query?.trim()) throw new Error('질문이 비어 있습니다.')
  if (!body.results?.length) throw new Error('합성할 검색 결과가 없습니다.')

  const openai = new OpenAI({ apiKey: key })
  const context = body.results
    .map((r, i) => `[#${i + 1}] similarity=${r.similarity.toFixed(4)}\n${r.text}`)
    .join('\n\n')

  const started = performance.now()
  const res = await openai.responses.create({
    model: MODEL,
    input: [
      {
        role: 'system',
        content:
          '너는 RAG 교육용 도우미다. 검색된 chunk만 근거로 답하고, 근거가 부족하면 부족하다고 명시한다. 마지막 줄에 근거 청크 번호를 `근거: #1, #2` 형식으로 적는다.',
      },
      {
        role: 'user',
        content: `질문:\n${body.query.trim()}\n\n검색 컨텍스트:\n${context}`,
      },
    ],
  })

  const answer = (res.output_text || '').trim()
  if (!answer) throw new Error('LLM 답변을 생성하지 못했습니다.')

  return {
    answer,
    model: MODEL,
    durationMs: Math.round(performance.now() - started),
  }
}
