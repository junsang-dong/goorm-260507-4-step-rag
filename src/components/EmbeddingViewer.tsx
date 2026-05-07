import { motion } from 'framer-motion'
import { BarChart3 } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useMemo } from 'react'
import { useRagStore } from '../store/ragStore'

const PREVIEW_DIMS = 36

export function EmbeddingViewer() {
  const chunks = useRagStore((s) => s.chunks)
  const vectors = useRagStore((s) => s.vectors)
  const embedModel = useRagStore((s) => s.embedModel)
  const embedDimension = useRagStore((s) => s.embedDimension)
  const embedDurationMs = useRagStore((s) => s.embedDurationMs)
  const embedProgress = useRagStore((s) => s.embedProgress)
  const embedPending = useRagStore((s) => s.steps.embed === 'pending')
  const previewChunkId = useRagStore((s) => s.previewChunkId)
  const setPreviewChunkId = useRagStore((s) => s.setPreviewChunkId)
  const runEmbed = useRagStore((s) => s.runEmbed)

  const chartData = useMemo(() => {
    const v = vectors.find((x) => x.id === previewChunkId) ?? vectors[0]
    if (!v) return []
    const slice = v.embedding.slice(0, PREVIEW_DIMS)
    return slice.map((value, i) => ({
      i: String(i),
      value: Number(value.toFixed(4)),
    }))
  }, [vectors, previewChunkId])

  const previewText = useMemo(() => {
    const v = vectors.find((x) => x.id === previewChunkId) ?? vectors[0]
    return v?.text.slice(0, 160) ?? ''
  }, [vectors, previewChunkId])

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5 shadow-lg shadow-black/40">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <BarChart3 className="h-5 w-5 text-sky-400" aria-hidden />
        <h2 className="text-lg font-semibold text-zinc-100">3. 임베딩</h2>
        <button
          type="button"
          disabled={!chunks.length || embedPending}
          onClick={() => void runEmbed()}
          className="ml-auto rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {embedPending ? '생성 중…' : '임베딩 생성'}
        </button>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 text-left">
          <div className="text-xs text-zinc-500">모델</div>
          <div className="font-mono text-sm text-zinc-200">{embedModel}</div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 text-left">
          <div className="text-xs text-zinc-500">차원</div>
          <div className="text-sm text-zinc-200">
            {vectors.length ? embedDimension : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 text-left">
          <div className="text-xs text-zinc-500">소요 시간</div>
          <div className="text-sm text-zinc-200">
            {embedDurationMs != null ? `${embedDurationMs} ms` : '—'}
          </div>
        </div>
      </div>

      <div className="mb-2">
        <div className="mb-1 flex justify-between text-xs text-zinc-500">
          <span>진행률 (UI 가이드)</span>
          <span>{Math.round(embedProgress)}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 to-violet-500"
            initial={false}
            animate={{ width: `${embedPending ? embedProgress : vectors.length ? 100 : embedProgress}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>
      </div>

      {vectors.length ? (
        <>
          <label className="mb-2 mt-4 block text-left text-xs font-medium text-zinc-400">
            미리보기 청크
            <select
              value={previewChunkId ?? vectors[0]?.id ?? ''}
              onChange={(e) => setPreviewChunkId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100 sm:max-w-md"
            >
              {vectors.map((v) => (
                <option key={v.id} value={v.id}>
                  #{v.id} — {v.text.slice(0, 48)}
                  {v.text.length > 48 ? '…' : ''}
                </option>
              ))}
            </select>
          </label>
          <p className="mb-3 line-clamp-2 text-left text-xs text-zinc-500">{previewText}</p>
          <div className="h-56 w-full text-zinc-200">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="i" tick={{ fill: '#71717a', fontSize: 10 }} interval={4} />
                <YAxis tick={{ fill: '#71717a', fontSize: 10 }} width={36} />
                <Tooltip
                  contentStyle={{
                    background: '#18181b',
                    border: '1px solid #3f3f46',
                    borderRadius: 8,
                  }}
                  labelFormatter={(l) => `차원 ${l}`}
                />
                <Bar dataKey="value" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-left text-[11px] text-zinc-600">
            막대: 벡터 앞쪽 {PREVIEW_DIMS}차원 (전체 {embedDimension}차원 중 일부)
          </p>
        </>
      ) : (
        <p className="py-6 text-center text-sm text-zinc-500">
          임베딩을 생성하면 벡터 차원 일부가 차트로 표시됩니다.
        </p>
      )}
    </div>
  )
}
