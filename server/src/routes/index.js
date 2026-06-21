import express from 'express'

export const router = express.Router()

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() })
})

router.get('/seeds/random', (_req, res) => {
  res.json({ seed: Math.floor(Math.random() * 999999) })
})
