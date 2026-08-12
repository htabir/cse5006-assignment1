import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express, {
  type ErrorRequestHandler,
  type Request,
  type Response,
} from 'express'
import cors from 'cors'
import { initialiseDatabase } from './db.js'
import { quotesRouter } from './routes/quotes.js'

const PORT = Number(process.env['PORT'] ?? 3001)

// Restricted rather than '*'.
const CLIENT_ORIGIN = 'http://localhost:5173'

// Built by `npm run build` in client/, and present only in the deployed image.
const CLIENT_BUILD = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../client/dist',
)

const app = express()

app.use(cors({ origin: CLIENT_ORIGIN }))
app.use(express.json())

app.get('/api/health', (_request: Request, response: Response) => {
  response.json({ ok: true })
})

app.use('/api/quotes', quotesRouter)

// Answer in JSON so the client never parses an HTML error page.
app.use('/api', (_request: Request, response: Response) => {
  response.status(404).json({ error: 'Not found' })
})

// In development the client is served by Vite, so this only applies once a
// build exists. Every path that is not an API call returns index.html, which is
// what lets a refresh on /quotes/3 work.
if (existsSync(CLIENT_BUILD)) {
  app.use(express.static(CLIENT_BUILD))
  app.get('*', (_request: Request, response: Response) => {
    response.sendFile(path.join(CLIENT_BUILD, 'index.html'))
  })
}

// Last line of defence: never let a bad request surface as a crash.
const handleErrors: ErrorRequestHandler = (error, _request, response, _next) => {
  // A parse failure is the caller's mistake, not a server fault.
  const isMalformedJson =
    error instanceof SyntaxError && 'body' in error && typeof error.body !== 'undefined'

  if (isMalformedJson) {
    response.status(400).json({ error: 'Request body must be valid JSON.' })
    return
  }

  console.error('Unexpected server error:', error)
  response.status(500).json({ error: 'Something went wrong on the server.' })
}

app.use(handleErrors)

initialiseDatabase()

app.listen(PORT, () => {
  console.log(`HealthCoverSim API listening on http://localhost:${PORT}`)
})
