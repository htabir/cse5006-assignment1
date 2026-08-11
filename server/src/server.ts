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

const app = express()

app.use(cors({ origin: CLIENT_ORIGIN }))
app.use(express.json())

app.get('/api/health', (_request: Request, response: Response) => {
  response.json({ ok: true })
})

app.use('/api/quotes', quotesRouter)

// Answer in JSON so the client never parses an HTML error page.
app.use((_request: Request, response: Response) => {
  response.status(404).json({ error: 'Not found' })
})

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
