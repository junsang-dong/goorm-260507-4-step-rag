import { apiPost } from './http'
import type { EmbedRequestBody, EmbedResponseBody } from '../types/rag'

export function postEmbed(body: EmbedRequestBody) {
  return apiPost<EmbedResponseBody>('/api/embed', body)
}
