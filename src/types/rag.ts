export type ChunkStrategy = 'recursive' | 'fixed' | 'sentence' | 'token'

export type TextChunk = {
  id: string
  text: string
  charCount: number
  tokenCount: number
}

export type VectorItem = {
  id: string
  text: string
  embedding: number[]
}

export type ChunkRequestBody = {
  text?: string
  pdfBase64?: string
  strategy?: ChunkStrategy
  chunkSize?: number
  chunkOverlap?: number
}

export type ChunkResponseBody = {
  chunks: TextChunk[]
  strategy: ChunkStrategy
  chunkSize: number
  chunkOverlap: number
  sourceLabel: string
}

export type EmbedRequestBody = {
  chunks: Pick<TextChunk, 'id' | 'text'>[]
}

export type EmbedResponseBody = {
  model: string
  dimension: number
  durationMs: number
  vectors: VectorItem[]
}

export type SearchRequestBody = {
  query: string
  vectors: VectorItem[]
  topK?: number
}

export type SearchResultItem = {
  id: string
  text: string
  similarity: number
}

export type SearchResponseBody = {
  queryEmbeddingMs: number
  results: SearchResultItem[]
  model: string
}

export type PipelineStep = 'input' | 'chunk' | 'embed' | 'search'
export type PipelineStatus = 'idle' | 'pending' | 'done' | 'error'

export type AnswerRequestBody = {
  query: string
  results: SearchResultItem[]
}

export type AnswerResponseBody = {
  answer: string
  model: string
  durationMs: number
}

