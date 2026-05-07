import { FileText, Upload } from 'lucide-react'
import { useCallback, useRef } from 'react'
import type { ChunkStrategy } from '../types/rag'
import { useRagStore } from '../store/ragStore'

const strategies: { value: ChunkStrategy; label: string; hint: string }[] = [
  { value: 'recursive', label: 'Recursive', hint: '문단·문장·단어 순으로 의미 단위 분할' },
  { value: 'fixed', label: 'Fixed (공백)', hint: '공백 기준 병합 후 일정 길이' },
  { value: 'sentence', label: 'Sentence', hint: '문장 단위로 모은 뒤 길이 제한' },
  { value: 'token', label: 'Token', hint: 'cl100k_base 토큰 길이 기준' },
]

function readTextFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result ?? ''))
    r.onerror = () => reject(r.error)
    r.readAsText(file)
  })
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => {
      const s = String(r.result ?? '')
      const i = s.indexOf(',')
      resolve(i >= 0 ? s.slice(i + 1) : s)
    }
    r.onerror = () => reject(r.error)
    r.readAsDataURL(file)
  })
}

export function InputPanel() {
  const fileRef = useRef<HTMLInputElement>(null)
  const documentText = useRagStore((s) => s.documentText)
  const pdfFileName = useRagStore((s) => s.pdfFileName)
  const chunkStrategy = useRagStore((s) => s.chunkStrategy)
  const chunkSize = useRagStore((s) => s.chunkSize)
  const chunkOverlap = useRagStore((s) => s.chunkOverlap)
  const runChunk = useRagStore((s) => s.runChunk)
  const chunkPending = useRagStore((s) => s.steps.chunk === 'pending')

  const setDocumentText = useRagStore((s) => s.setDocumentText)
  const setPdf = useRagStore((s) => s.setPdf)
  const setChunkStrategy = useRagStore((s) => s.setChunkStrategy)
  const setChunkSize = useRagStore((s) => s.setChunkSize)
  const setChunkOverlap = useRagStore((s) => s.setChunkOverlap)
  const resetPipeline = useRagStore((s) => s.resetPipeline)

  const onFiles = useCallback(
    async (files: FileList | null) => {
      const f = files?.[0]
      if (!f) return
      if (f.name.toLowerCase().endsWith('.pdf')) {
        const b64 = await fileToBase64(f)
        setPdf(b64, f.name)
        return
      }
      if (f.name.toLowerCase().endsWith('.txt')) {
        const t = await readTextFile(f)
        setDocumentText(t)
        setPdf(null, null)
        return
      }
      setDocumentText(await readTextFile(f))
      setPdf(null, null)
    },
    [setDocumentText, setPdf],
  )

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5 shadow-lg shadow-black/40">
      <div className="mb-4 flex items-center gap-2">
        <FileText className="h-5 w-5 text-violet-400" aria-hidden />
        <h2 className="text-lg font-semibold text-zinc-100">1. 문서 입력</h2>
      </div>

      <p className="mb-2 text-left text-[11px] text-zinc-500">
        텍스트와 PDF를 함께 두면 청킹 시 텍스트가 우선됩니다. PDF만 쓰려면 입력창을 비우세요.
      </p>

      <textarea
        value={documentText}
        onChange={(e) => {
          setDocumentText(e.target.value)
          if (e.target.value.trim()) setPdf(null, null)
        }}
        placeholder="뉴스, 리포트, 메뉴얼 등을 붙여 넣거나 TXT/PDF를 업로드하세요."
        rows={10}
        className="mb-3 w-full resize-y rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.pdf,text/plain,application/pdf"
          className="hidden"
          onChange={(e) => void onFiles(e.target.files)}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-600 bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-700"
        >
          <Upload className="h-4 w-4" aria-hidden />
          TXT / PDF 업로드
        </button>
        {pdfFileName ? (
          <span className="text-xs text-zinc-400">PDF: {pdfFileName}</span>
        ) : null}
        <button
          type="button"
          onClick={() => resetPipeline()}
          className="ml-auto text-xs text-zinc-500 underline decoration-zinc-600 hover:text-zinc-300"
        >
          파이프라인 초기화
        </button>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-zinc-400">
          청크 전략
          <select
            value={chunkStrategy}
            onChange={(e) => setChunkStrategy(e.target.value as ChunkStrategy)}
            className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100"
          >
            {strategies.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-[11px] font-normal text-zinc-600">
            {strategies.find((s) => s.value === chunkStrategy)?.hint}
          </span>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-xs font-medium text-zinc-400">
            청크 크기
            <input
              type="number"
              min={50}
              max={8000}
              value={chunkSize}
              onChange={(e) => setChunkSize(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100"
            />
            <span className="mt-1 block text-[11px] text-zinc-600">
              {chunkStrategy === 'token' ? '토큰 수' : '문자 수'}
            </span>
          </label>
          <label className="block text-xs font-medium text-zinc-400">
            오버랩
            <input
              type="number"
              min={0}
              max={chunkSize - 1}
              value={chunkOverlap}
              onChange={(e) => setChunkOverlap(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100"
            />
          </label>
        </div>
      </div>

      <button
        type="button"
        disabled={chunkPending}
        onClick={() => void runChunk()}
        className="w-full rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {chunkPending ? '청킹 중…' : '청킹 실행'}
      </button>
    </div>
  )
}
