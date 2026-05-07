import { create } from 'zustand'
import { postAnswer } from '../api/answer'
import { postChunk } from '../api/chunk'
import { postEmbed } from '../api/embed'
import { postSearch } from '../api/search'
import type {
  AnswerResponseBody,
  ChunkRequestBody,
  ChunkResponseBody,
  ChunkStrategy,
  PipelineStatus,
  PipelineStep,
  SearchResponseBody,
  TextChunk,
  VectorItem,
} from '../types/rag'

type StepMap = Record<PipelineStep, PipelineStatus>

const initialSteps: StepMap = {
  input: 'done',
  chunk: 'idle',
  embed: 'idle',
  search: 'idle',
}

type RagState = {
  documentText: string
  pdfBase64: string | null
  pdfFileName: string | null
  chunkStrategy: ChunkStrategy
  chunkSize: number
  chunkOverlap: number
  chunkMeta: Omit<ChunkResponseBody, 'chunks'> | null
  chunks: TextChunk[]
  vectors: VectorItem[]
  embedModel: string
  embedDimension: number
  embedDurationMs: number | null
  embedProgress: number
  searchQuery: string
  topK: number
  searchResult: SearchResponseBody | null
  answerResult: AnswerResponseBody | null
  answerPending: boolean
  steps: StepMap
  error: string | null
  previewChunkId: string | null

  setDocumentText: (v: string) => void
  setPdf: (base64: string | null, name: string | null) => void
  setChunkStrategy: (s: ChunkStrategy) => void
  setChunkSize: (n: number) => void
  setChunkOverlap: (n: number) => void
  setSearchQuery: (q: string) => void
  setTopK: (k: number) => void
  setPreviewChunkId: (id: string | null) => void
  clearError: () => void

  runChunk: () => Promise<void>
  runEmbed: () => Promise<void>
  runSearch: () => Promise<void>
  runAnswer: () => Promise<void>
  resetPipeline: () => void
}

function setStep(steps: StepMap, step: PipelineStep, status: PipelineStatus): StepMap {
  return { ...steps, [step]: status }
}

export const useRagStore = create<RagState>((set, get) => ({
  documentText: '',
  pdfBase64: null,
  pdfFileName: null,
  chunkStrategy: 'recursive',
  chunkSize: 500,
  chunkOverlap: 100,
  chunkMeta: null,
  chunks: [],
  vectors: [],
  embedModel: 'text-embedding-3-small',
  embedDimension: 1536,
  embedDurationMs: null,
  embedProgress: 0,
  searchQuery: '',
  topK: 5,
  searchResult: null,
  answerResult: null,
  answerPending: false,
  steps: { ...initialSteps },
  error: null,
  previewChunkId: null,

  setDocumentText: (v) =>
    set({
      documentText: v,
      steps: setStep(get().steps, 'input', v.trim() ? 'done' : 'idle'),
    }),
  setPdf: (base64, name) =>
    set({
      pdfBase64: base64,
      pdfFileName: name,
      steps: setStep(get().steps, 'input', base64 ? 'done' : 'idle'),
    }),
  setChunkStrategy: (s) => set({ chunkStrategy: s }),
  setChunkSize: (n) => set({ chunkSize: n }),
  setChunkOverlap: (n) => set({ chunkOverlap: n }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setTopK: (k) => set({ topK: k }),
  setPreviewChunkId: (id) => set({ previewChunkId: id }),
  clearError: () => set({ error: null }),

  runChunk: async () => {
    const {
      documentText,
      pdfBase64,
      chunkStrategy,
      chunkSize,
      chunkOverlap,
    } = get()
    const hasText = documentText.trim().length > 0
    const hasPdf = Boolean(pdfBase64)
    if (!hasText && !hasPdf) {
      set({ error: '텍스트를 붙여 넣거나 PDF를 업로드하세요.' })
      return
    }
    set({
      error: null,
      steps: {
        ...get().steps,
        chunk: 'pending',
        embed: 'idle',
        search: 'idle',
      },
      chunks: [],
      vectors: [],
      chunkMeta: null,
      searchResult: null,
      answerResult: null,
      answerPending: false,
      embedDurationMs: null,
      embedProgress: 0,
    })
    try {
      const body: ChunkRequestBody = {
        strategy: chunkStrategy,
        chunkSize,
        chunkOverlap,
      }
      if (hasText) body.text = documentText
      else if (hasPdf) body.pdfBase64 = pdfBase64!

      const finalRes = await postChunk(body)

      set({
        chunks: finalRes.chunks,
        chunkMeta: {
          strategy: finalRes.strategy,
          chunkSize: finalRes.chunkSize,
          chunkOverlap: finalRes.chunkOverlap,
          sourceLabel: finalRes.sourceLabel,
        },
        steps: setStep(get().steps, 'chunk', 'done'),
        previewChunkId: finalRes.chunks[0]?.id ?? null,
      })
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      set({
        error: msg,
        steps: setStep(get().steps, 'chunk', 'error'),
      })
    }
  },

  runEmbed: async () => {
    const { chunks } = get()
    if (!chunks.length) {
      set({ error: '먼저 청킹을 완료하세요.' })
      return
    }
    set({
      error: null,
      steps: { ...get().steps, embed: 'pending', search: 'idle' },
      searchResult: null,
      answerResult: null,
      answerPending: false,
      embedProgress: 8,
    })
    const timer = window.setInterval(() => {
      set((s) => ({
        embedProgress: Math.min(92, s.embedProgress + Math.random() * 12),
      }))
    }, 220)
    try {
      const res = await postEmbed({
        chunks: chunks.map((c) => ({ id: c.id, text: c.text })),
      })
      window.clearInterval(timer)
      set({
        vectors: res.vectors,
        embedModel: res.model,
        embedDimension: res.dimension,
        embedDurationMs: res.durationMs,
        embedProgress: 100,
        steps: setStep(get().steps, 'embed', 'done'),
      })
    } catch (e) {
      window.clearInterval(timer)
      const msg = e instanceof Error ? e.message : String(e)
      set({
        error: msg,
        embedProgress: 0,
        steps: setStep(get().steps, 'embed', 'error'),
      })
    }
  },

  runSearch: async () => {
    const { searchQuery, vectors, topK } = get()
    if (!searchQuery.trim()) {
      set({ error: '검색 질문을 입력하세요.' })
      return
    }
    if (!vectors.length) {
      set({ error: '먼저 임베딩을 생성하세요.' })
      return
    }
    set({
      error: null,
      answerResult: null,
      answerPending: false,
      steps: { ...get().steps, search: 'pending' },
    })
    try {
      const res = await postSearch({
        query: searchQuery.trim(),
        vectors,
        topK,
      })
      set({
        searchResult: res,
        steps: setStep(get().steps, 'search', 'done'),
      })
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      set({
        error: msg,
        steps: setStep(get().steps, 'search', 'error'),
      })
    }
  },

  runAnswer: async () => {
    const { searchQuery, searchResult } = get()
    if (!searchResult?.results.length) {
      set({ error: '먼저 검색을 실행하세요.' })
      return
    }
    set({ error: null, answerPending: true })
    try {
      const res = await postAnswer({
        query: searchQuery.trim(),
        results: searchResult.results,
      })
      set({ answerResult: res, answerPending: false })
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      set({ error: msg, answerPending: false })
    }
  },

  resetPipeline: () => {
    const hasInput = Boolean(get().documentText.trim() || get().pdfBase64)
    set({
      chunks: [],
      vectors: [],
      chunkMeta: null,
      searchResult: null,
      answerResult: null,
      answerPending: false,
      embedDurationMs: null,
      embedProgress: 0,
      steps: {
        input: hasInput ? 'done' : 'idle',
        chunk: 'idle',
        embed: 'idle',
        search: 'idle',
      },
      previewChunkId: null,
      error: null,
    })
  },
}))
