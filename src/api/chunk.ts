import { apiPost } from './http'
import type { ChunkRequestBody, ChunkResponseBody } from '../types/rag'

export function postChunk(body: ChunkRequestBody) {
  return apiPost<ChunkResponseBody>('/api/chunk', body)
}
