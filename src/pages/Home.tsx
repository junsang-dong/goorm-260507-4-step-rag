import { AlertCircle } from 'lucide-react'
import { ChunkViewer } from '../components/ChunkViewer'
import { EmbeddingViewer } from '../components/EmbeddingViewer'
import { InputPanel } from '../components/InputPanel'
import { PipelineStatus } from '../components/PipelineStatus'
import { SearchPanel } from '../components/SearchPanel'
import { useRagStore } from '../store/ragStore'

export function Home() {
  const error = useRagStore((s) => s.error)
  const clearError = useRagStore((s) => s.clearError)

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-950 via-zinc-950 to-zinc-900">
      <header className="border-b border-zinc-800/80 bg-zinc-950/90 px-4 py-8 backdrop-blur">
        <div className="mx-auto max-w-6xl text-left">
          <p className="mb-1 text-xs font-medium uppercase tracking-widest text-violet-400">
            RAG 교육용 MVP
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-50 sm:text-4xl">
            입력 → 청킹 → 임베딩 → 검색
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-400">
            문서를 넣고 각 단계가 어떻게 동작하는지 시각적으로 따라가 보세요. 백엔드는 Vercel
            Serverless + OpenAI <code className="rounded bg-zinc-800 px-1">text-embedding-3-small</code>{' '}
            를 사용합니다.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-900/60 bg-red-950/40 px-4 py-3 text-sm text-red-200"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <div className="flex-1">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => clearError()}
                className="mt-2 text-xs underline decoration-red-400/50 hover:text-white"
              >
                닫기
              </button>
            </div>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
          <InputPanel />
          <div className="lg:sticky lg:top-6 lg:self-start">
            <PipelineStatus />
          </div>
        </div>

        <ChunkViewer />
        <EmbeddingViewer />
        <SearchPanel />
      </main>

      <footer className="border-t border-zinc-800 py-6 text-center text-xs text-zinc-600">
        로컬 개발: <code className="text-zinc-500">npm run dev</code> (Vite + API 8787 프록시) · 배포 시{' '}
        <code className="text-zinc-500">OPENAI_API_KEY</code> 를 Vercel 환경 변수에 설정하세요.
      </footer>
    </div>
  )
}
