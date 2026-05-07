import { motion } from 'framer-motion'
import { Check, Circle, Loader2, XCircle } from 'lucide-react'
import type { PipelineStatus as PStatus, PipelineStep } from '../types/rag'
import { useRagStore } from '../store/ragStore'

const labels: Record<PipelineStep, string> = {
  input: '정보 입력',
  chunk: '청킹',
  embed: '임베딩',
  search: '시맨틱 검색',
}

function StepIcon({ status }: { status: PStatus }) {
  if (status === 'pending')
    return <Loader2 className="h-5 w-5 animate-spin text-violet-400" aria-hidden />
  if (status === 'done')
    return <Check className="h-5 w-5 text-emerald-400" aria-hidden />
  if (status === 'error')
    return <XCircle className="h-5 w-5 text-red-400" aria-hidden />
  return <Circle className="h-5 w-5 text-zinc-600" aria-hidden />
}

export function PipelineStatus() {
  const steps = useRagStore((s) => s.steps)
  const order: PipelineStep[] = ['input', 'chunk', 'embed', 'search']

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-5 shadow-lg shadow-black/40">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-400">
        파이프라인 상태
      </h2>
      <ol className="space-y-3">
        {order.map((key, i) => (
          <motion.li
            key={key}
            layout
            className="flex items-center gap-3 rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-3 py-2.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-800/80">
              <StepIcon status={steps[key]} />
            </div>
            <div className="flex-1 text-left">
              <div className="text-sm font-medium text-zinc-100">
                {i + 1}. {labels[key]}
              </div>
              <div className="text-xs text-zinc-500">
                {steps[key] === 'idle' && '대기'}
                {steps[key] === 'pending' && '처리 중…'}
                {steps[key] === 'done' && '완료'}
                {steps[key] === 'error' && '오류'}
              </div>
            </div>
          </motion.li>
        ))}
      </ol>
    </div>
  )
}
