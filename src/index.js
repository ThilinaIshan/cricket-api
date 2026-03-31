import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import AppState from './models/AppState.js'
import Tournament from './models/Tournament.js'

const PORT = Number(process.env.PORT) || 3001
const MONGODB_URI = process.env.MONGODB_URI

if (!MONGODB_URI) {
  console.error('Set MONGODB_URI in .env (see .env.example)')
  process.exit(1)
}

function parseCorsOrigin(raw) {
  if (!raw || raw === '*') return true
  const list = raw.split(',').map((s) => s.trim()).filter(Boolean)
  if (list.length === 1) return list[0]
  return list
}

/** Copy legacy singleton `tournaments[]` into per-tournament documents (runs once). */
async function migrateFromSingletonIfNeeded() {
  const existing = await Tournament.countDocuments()
  if (existing > 0) return
  const legacy = await AppState.findOne({ key: 'singleton' }).lean()
  const list = legacy?.tournaments
  if (!Array.isArray(list) || list.length === 0) return
  let n = 0
  for (const t of list) {
    if (!t?.id) continue
    await Tournament.create({ tournamentId: t.id, data: t })
    n++
  }
  if (n > 0) {
    console.log(
      `Migrated ${n} tournament(s) from AppState singleton → collection "tournaments" (one document each).`,
    )
  }
}

const app = express()
app.use(express.json({ limit: '20mb' }))
app.use(
  cors({
    origin: parseCorsOrigin(process.env.CORS_ORIGIN),
  }),
)

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

app.get('/api/state', async (_req, res) => {
  try {
    const docs = await Tournament.find({}).sort({ createdAt: 1 }).lean()
    const tournaments = docs.map((d) => d.data).filter(Boolean)
    res.json({ tournaments })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.put('/api/state', async (req, res) => {
  try {
    const body = req.body
    if (!body || typeof body !== 'object' || !Array.isArray(body.tournaments)) {
      res.status(400).json({ error: 'Body must be { tournaments: array }' })
      return
    }
    const tournaments = body.tournaments
    const incomingIds = [...new Set(tournaments.map((t) => t?.id).filter(Boolean))]

    await Tournament.deleteMany({ tournamentId: { $nin: incomingIds } })

    for (const t of tournaments) {
      if (!t?.id) continue
      await Tournament.findOneAndUpdate(
        { tournamentId: t.id },
        { $set: { data: t } },
        { upsert: true, new: true },
      )
    }

    res.json({ ok: true })
  } catch (err) {
    res.status(400).json({ error: err.message })
  }
})

await mongoose.connect(MONGODB_URI)
await migrateFromSingletonIfNeeded()
app.listen(PORT, () => {
  console.log(`Cricket API listening on http://localhost:${PORT}`)
})
