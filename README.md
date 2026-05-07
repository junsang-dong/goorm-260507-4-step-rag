# RAG 교육용 MVP

입력한 문서가 **청킹 → 임베딩 → 시맨틱 검색**으로 처리되는 전 과정을 시각적으로 보여주는 교육/실습형 RAG 웹앱입니다.

## 핵심 목표

- 사용자가 문서를 직접 입력하거나 업로드
- 청크가 어떻게 나뉘는지 확인
- 임베딩 생성 상태/차원/시간 확인
- 질의 시 검색 결과와 유사도 분포 확인
- 검색 결과를 기반으로 `gpt-4o-mini` 합성 답변 생성

## 주요 기능

### 1) 문서 입력
- 텍스트 붙여넣기
- TXT/PDF 업로드 (`pdf-parse`)

### 2) 청킹(Chunking)
- 전략 선택 지원
  - `recursive`
  - `fixed`
  - `sentence`
  - `token`
- `chunkSize`, `chunkOverlap` 조절
- 청크별 문자 수/토큰 수 표시

### 3) 임베딩(Embedding)
- 모델: `text-embedding-3-small`
- 진행률 바, 소요 시간, 벡터 차원 표시
- 일부 차원 벡터를 차트로 시각화

### 4) 시맨틱 검색 + LLM 합성
- 질의 임베딩 생성 후 코사인 유사도 기반 Top-K 검색
- 검색 결과 유사도 분포 차트 표시
- `gpt-4o-mini`로 검색 결과 기반 답변 합성

## 기술 스택

- Frontend: React, Vite, TypeScript, Tailwind CSS, Zustand, Recharts, Framer Motion
- Backend: Node 기반 API (`api/` Vercel serverless 호환), 로컬 개발 API 서버
- AI: OpenAI Embeddings (`text-embedding-3-small`), OpenAI Responses (`gpt-4o-mini`)
- Chunking: `@langchain/textsplitters`

## 프로젝트 구조

```text
api/
  chunk.ts
  embed.ts
  search.ts
  answer.ts
lib/rag/
  chunkEngine.ts
  embedService.ts
  searchService.ts
  answerService.ts
  cosine.ts
src/
  api/
  components/
  pages/
  store/
  types/
  utils/
scripts/
  dev-api.ts
```

## API 요약

- `POST /api/chunk`
  - 입력 텍스트/PDF를 청크 배열로 변환
- `POST /api/embed`
  - 청크 배열을 임베딩 벡터로 변환
- `POST /api/search`
  - 질의 + 벡터 목록으로 Top-K 검색
- `POST /api/answer`
  - 검색 결과를 기반으로 LLM 합성 답변 생성

## 실행 방법

### 1) 환경 변수 설정

```bash
cp .env.example .env
```

`.env` 파일에 OpenAI 키를 입력합니다.

```env
OPENAI_API_KEY=sk-...
```

### 2) 의존성 설치

```bash
npm install
```

### 3) 개발 서버 실행

기본(프론트 + API 동시 실행):

```bash
npm run dev
```

포트 분리 참고:
- 프론트(Vite): `http://localhost:5151` (실행 옵션에 따라 변경 가능)
- API(dev-api): `http://127.0.0.1:8787`

### 4) 빌드/검증

```bash
npm run lint
npm run build
```

## 주의 사항

- `.env`(실제 키 포함)는 절대 커밋하지 마세요.
- 현재 검색은 서버리스 특성상 **요청 본문으로 벡터를 전달하는 무상태 방식**입니다.
- 프로덕션에서는 Vercel 환경 변수에 `OPENAI_API_KEY`를 설정하세요.

## 확장 아이디어

- 벡터 DB 연동(Chroma/Pinecone/Qdrant)
- Hybrid Search(키워드 + 의미 검색)
- Reranking 추가
- 멀티 문서/세션 저장
