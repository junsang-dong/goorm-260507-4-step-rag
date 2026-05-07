import 'dotenv/config'
import { createServer } from 'node:http'
import { runChunk } from '../lib/rag/chunkEngine'
import { runEmbed } from '../lib/rag/embedService'
import { runSearch } from '../lib/rag/searchService'
import { runAnswer } from '../lib/rag/answerService'

const PORT = 8787

function readBody(req: import('node:http').IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function sendJson(
  res: import('node:http').ServerResponse,
  status: number,
  data: unknown,
) {
  const body = JSON.stringify(data)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(body)
}

createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    res.end()
    return
  }

  const url = req.url?.split('?')[0] ?? ''

  try {
    if (req.method === 'POST' && url === '/api/chunk') {
      const raw = await readBody(req)
      const result = await runChunk(JSON.parse(raw || '{}'))
      sendJson(res, 200, result)
      return
    }
    if (req.method === 'POST' && url === '/api/embed') {
      const raw = await readBody(req)
      const result = await runEmbed(JSON.parse(raw || '{}'))
      sendJson(res, 200, result)
      return
    }
    if (req.method === 'POST' && url === '/api/search') {
      const raw = await readBody(req)
      const result = await runSearch(JSON.parse(raw || '{}'))
      sendJson(res, 200, result)
      return
    }
    if (req.method === 'POST' && url === '/api/answer') {
      const raw = await readBody(req)
      const result = await runAnswer(JSON.parse(raw || '{}'))
      sendJson(res, 200, result)
      return
    }
    sendJson(res, 404, { error: 'Not found' })
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    const code = msg.includes('OPENAI_API_KEY') ? 503 : 400
    sendJson(res, code, { error: msg })
  }
}).listen(PORT, () => {
  console.log(`[dev-api] http://127.0.0.1:${PORT}`)
})
