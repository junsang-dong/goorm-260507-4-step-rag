import { apiPost } from './http'
import type { AnswerRequestBody, AnswerResponseBody } from '../types/rag'

export function postAnswer(body: AnswerRequestBody) {
  return apiPost<AnswerResponseBody>('/api/answer', body)
}
