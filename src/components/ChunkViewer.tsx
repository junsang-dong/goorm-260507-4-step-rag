import { motion } from 'framer-motion'
import { Boxes } from 'lucide-react'
import { useRagStore } from '../store/ragStore'

export function ChunkViewer() {
  const chunks = useRagStore((s) => s.chunks)
  const chunkMeta = useRagStore((s) => s.chunkMeta)

  if (!chunks.length) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/40 p-8 text-center text-sm text-zinc-500">
        청킹을 실행하면 여기에 조각 단위로 표시됩니다.
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5 shadow-lg shadow-black/40">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Boxes className="h-5 w-5 text-amber-400" aria-hidden />
        <h2 className="text-lg font-semibold text-zinc-100">2. 청크 뷰어</h2>
        {chunkMeta ? (
          <div className="ml-auto flex flex-wrap gap-2 text-xs text-zinc-400">
            <span className="rounded-full bg-zinc-800 px-2 py-0.5">
              소스: {chunkMeta.sourceLabel}
            </span>
            <span className="rounded-full bg-zinc-800 px-2 py-0.5">
              전략: {chunkMeta.strategy}
            </span>
            <span className="rounded-full bg-zinc-800 px-2 py-0.5">
              개수: {chunks.length}
            </span>
            <span className="rounded-full bg-zinc-800 px-2 py-0.5">
              크기/오버랩: {chunkMeta.chunkSize} / {chunkMeta.chunkOverlap}
            </span>
          </div>
        ) : null}
      </div>

      <ul className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
        {chunks.map((c, idx) => (
          <motion.li
            key={c.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.02 }}
            className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-left"
          >
            <div className="mb-1 flex flex-wrap gap-2 text-xs text-zinc-500">
              <span className="font-mono text-violet-300">#{c.id}</span>
              <span>{c.charCount}자</span>
              <span>~{c.tokenCount} 토큰</span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">{c.text}</p>
          </motion.li>
        ))}
      </ul>
    </div>
  )
}
