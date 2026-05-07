import {
  CharacterTextSplitter,
  RecursiveCharacterTextSplitter,
  TokenTextSplitter,
} from '@langchain/textsplitters'
import { getEncoding } from 'js-tiktoken'
import { PDFParse } from 'pdf-parse'
import type {
  ChunkRequestBody,
  ChunkResponseBody,
  ChunkStrategy,
  TextChunk,
} from './types'

const DEFAULT_SIZE = 500
const DEFAULT_OVERLAP = 100

function countTokens(text: string, enc: ReturnType<typeof getEncoding>): number {
  return enc.encode(text).length
}

function sentenceSplitAndMerge(
  text: string,
  chunkSize: number,
  chunkOverlap: number,
): string[] {
  const parts = text.split(/(?<=[.!?…])\s+/u).filter((p) => p.trim().length > 0)
  const merged: string[] = []
  let cur = ''
  for (const p of parts) {
    const next = cur ? `${cur} ${p}` : p
    if (next.length <= chunkSize) {
      cur = next
    } else {
      if (cur) merged.push(cur)
      cur = p.length > chunkSize ? p.slice(0, chunkSize) : p
    }
  }
  if (cur) merged.push(cur)

  if (chunkOverlap <= 0 || merged.length < 2) return merged

  const withOverlap: string[] = []
  for (let i = 0; i < merged.length; i++) {
    let piece = merged[i]!
    if (i > 0) {
      const prev = merged[i - 1]!
      const tail = prev.slice(Math.max(0, prev.length - chunkOverlap))
      piece = `${tail}\n${piece}`
    }
    withOverlap.push(piece)
  }
  return withOverlap
}

async function runSplitter(
  text: string,
  strategy: ChunkStrategy,
  chunkSize: number,
  chunkOverlap: number,
): Promise<string[]> {
  switch (strategy) {
    case 'recursive': {
      const splitter = new RecursiveCharacterTextSplitter({
        chunkSize,
        chunkOverlap,
        separators: ['\n\n', '\n', '. ', ' ', ''],
      })
      return splitter.splitText(text)
    }
    case 'fixed': {
      const splitter = new CharacterTextSplitter({
        chunkSize,
        chunkOverlap,
        separator: ' ',
      })
      return splitter.splitText(text)
    }
    case 'sentence':
      return sentenceSplitAndMerge(text, chunkSize, chunkOverlap)
    case 'token': {
      const splitter = new TokenTextSplitter({
        chunkSize,
        chunkOverlap,
        encodingName: 'cl100k_base',
      })
      return splitter.splitText(text)
    }
    default:
      return new RecursiveCharacterTextSplitter({
        chunkSize,
        chunkOverlap,
      }).splitText(text)
  }
}

async function resolveText(body: ChunkRequestBody): Promise<{ text: string; sourceLabel: string }> {
  if (body.pdfBase64?.trim()) {
    const raw = Buffer.from(body.pdfBase64, 'base64')
    const parser = new PDFParse({ data: new Uint8Array(raw) })
    try {
      const tr = await parser.getText()
      const text = tr.text?.trim() ?? ''
      if (!text) throw new Error('PDF에서 텍스트를 추출하지 못했습니다.')
      return { text, sourceLabel: 'PDF' }
    } finally {
      await parser.destroy()
    }
  }
  const text = body.text?.trim() ?? ''
  if (!text) throw new Error('텍스트 또는 PDF 데이터가 필요합니다.')
  return { text, sourceLabel: '텍스트' }
}

export async function runChunk(body: ChunkRequestBody): Promise<ChunkResponseBody> {
  const { text, sourceLabel } = await resolveText(body)
  const strategy: ChunkStrategy = body.strategy ?? 'recursive'
  let chunkSize = body.chunkSize ?? DEFAULT_SIZE
  let chunkOverlap = body.chunkOverlap ?? DEFAULT_OVERLAP

  if (strategy === 'token') {
    chunkSize = Math.max(16, Math.min(chunkSize, 8192))
    chunkOverlap = Math.min(chunkOverlap, chunkSize - 1)
  } else {
    chunkSize = Math.max(50, Math.min(chunkSize, 8000))
    chunkOverlap = Math.min(chunkOverlap, chunkSize - 1)
  }

  const pieces = await runSplitter(text, strategy, chunkSize, chunkOverlap)
  const enc = getEncoding('cl100k_base')
  const chunks: TextChunk[] = pieces.map((t, i) => ({
    id: String(i + 1),
    text: t,
    charCount: t.length,
    tokenCount: countTokens(t, enc),
  }))

  return {
    chunks,
    strategy,
    chunkSize,
    chunkOverlap,
    sourceLabel,
  }
}
