import Database from 'better-sqlite3'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import path from 'path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const db = new Database(path.join(__dirname, '../../slowroads.db'))

// Init schema
const schema = readFileSync(path.join(__dirname, 'schema.sql'), 'utf8')
db.exec(schema)

export function saveSession(data) {
  const stmt = db.prepare(`
    INSERT INTO sessions (seed, biome, car, distance, duration, max_speed)
    VALUES (@seed, @biome, @car, @distance, @duration, @max_speed)
  `)
  return stmt.run(data)
}

export function getLeaderboard(biome, limit = 20) {
  const stmt = db.prepare(`
    SELECT nickname, biome, distance, max_speed, car, created_at
    FROM leaderboard
    WHERE biome = ?
    ORDER BY distance DESC
    LIMIT ?
  `)
  return stmt.all(biome, limit)
}

export function addLeaderboardEntry(data) {
  const stmt = db.prepare(`
    INSERT INTO leaderboard (nickname, biome, distance, max_speed, car)
    VALUES (@nickname, @biome, @distance, @max_speed, @car)
  `)
  return stmt.run(data)
}

export default db
