import { apiPost } from './http'
import type { SearchRequestBody, SearchResponseBody } from '../types/rag'

export function postSearch(body: SearchRequestBody) {
  return apiPost<SearchResponseBody>('/api/search', body)
}
