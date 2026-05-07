import { motion } from 'framer-motion'
import { Bot, Search, Sparkles } from 'lucide-react'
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

export function SearchPanel() {
  const searchQuery = useRagStore((s) => s.searchQuery)
  const setSearchQuery = useRagStore((s) => s.setSearchQuery)
  const topK = useRagStore((s) => s.topK)
  const setTopK = useRagStore((s) => s.setTopK)
  const vectors = useRagStore((s) => s.vectors)
  const searchResult = useRagStore((s) => s.searchResult)
  const answerResult = useRagStore((s) => s.answerResult)
  const answerPending = useRagStore((s) => s.answerPending)
  const searchPending = useRagStore((s) => s.steps.search === 'pending')
  const runSearch = useRagStore((s) => s.runSearch)
  const runAnswer = useRagStore((s) => s.runAnswer)

  const distributionData = useMemo(
    () =>
      (searchResult?.results ?? []).map((r, idx) => ({
        rank: `#${idx + 1}`,
        similarity: Number(r.similarity.toFixed(4)),
        chunkId: r.id,
      })),
    [searchResult],
  )

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5 shadow-lg shadow-black/40">
      <div className="mb-4 flex items-center gap-2">
        <Search className="h-5 w-5 text-emerald-400" aria-hidden />
        <h2 className="text-lg font-semibold text-zinc-100">4. 시맨틱 검색 + LLM 합성</h2>
      </div>

      <p className="mb-3 text-left text-xs leading-relaxed text-zinc-500">
        질문 임베딩 후 청크들과 코사인 유사도를 계산하고, 상위 결과를 바탕으로
        <code className="mx-1 rounded bg-zinc-800 px-1">gpt-4o-mini</code>가 답변을 합성합니다.
      </p>

      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="예: 버크셔의 현금 보유에 대해 뭐라고 했나요?"
          className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        <label className="flex items-center gap-2 text-xs text-zinc-400">
          Top-K
          <input
            type="number"
            min={1}
            max={20}
            value={topK}
            onChange={(e) => setTopK(Number(e.target.value))}
            className="w-16 rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-2 text-sm text-zinc-100"
          />
        </label>
        <button
          type="button"
          disabled={!vectors.length || searchPending}
          onClick={() => void runSearch()}
          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {searchPending ? '검색 중…' : '검색'}
        </button>
        <button
          type="button"
          disabled={!searchResult?.results.length || answerPending || searchPending}
          onClick={() => void runAnswer()}
          className="inline-flex items-center gap-1 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" aria-hidden />
          {answerPending ? '답변 생성 중…' : 'GPT-4o-mini 답변 생성'}
        </button>
      </div>

      {searchResult ? (
        <div className="mt-4 text-left">
          <div className="mb-2 text-xs text-zinc-500">
            질의 임베딩: {searchResult.queryEmbeddingMs} ms · 모델 {searchResult.model}
          </div>

          <div className="mb-5 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3">
            <div className="mb-2 text-sm font-medium text-zinc-200">유사도 분포 차트</div>
            <div className="h-52 w-full text-zinc-200">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distributionData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="rank" tick={{ fill: '#71717a', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#71717a', fontSize: 11 }} domain={[0, 1]} width={40} />
                  <Tooltip
                    contentStyle={{
                      background: '#18181b',
                      border: '1px solid #3f3f46',
                      borderRadius: 8,
                    }}
                    formatter={(value) => [Number(value ?? 0).toFixed(4), 'similarity']}
                    labelFormatter={(label, payload) => {
                      const item = payload?.[0]?.payload as { chunkId?: string } | undefined
                      return `${label}${item?.chunkId ? ` (chunk #${item.chunkId})` : ''}`
                    }}
                  />
                  <Bar dataKey="similarity" fill="#34d399" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <ol className="space-y-3">
            {searchResult.results.map((r, idx) => (
              <motion.li
                key={`${r.id}-${idx}`}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3"
              >
                <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded bg-emerald-900/50 px-2 py-0.5 font-mono text-emerald-300">
                    #{idx + 1}
                  </span>
                  <span className="text-zinc-500">청크 #{r.id}</span>
                  <span className="ml-auto font-mono text-amber-300">
                    유사도 {r.similarity.toFixed(4)}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-sm text-zinc-200">{r.text}</p>
              </motion.li>
            ))}
          </ol>

          <div className="mt-5 rounded-xl border border-violet-900/40 bg-violet-950/20 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-violet-200">
              <Bot className="h-4 w-4" aria-hidden />
              LLM 합성 답변
            </div>
            {answerResult ? (
              <>
                <p className="mb-2 whitespace-pre-wrap text-sm leading-relaxed text-zinc-100">
                  {answerResult.answer}
                </p>
                <p className="text-xs text-zinc-500">
                  모델: {answerResult.model} · 생성 시간: {answerResult.durationMs} ms
                </p>
              </>
            ) : (
              <p className="text-sm text-zinc-500">
                검색 결과를 확인한 뒤 <span className="text-violet-300">GPT-4o-mini 답변 생성</span>
                버튼을 눌러 요약/합성 답변을 만드세요.
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="py-4 text-center text-sm text-zinc-500">
          임베딩 후 질문을 입력하고 검색을 실행하세요.
        </p>
      )}
    </div>
  )
}
