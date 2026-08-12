import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// Set in the container so the database lives on a mounted volume and survives
// the image being rebuilt.
const DATABASE_FILE = process.env['DATABASE_PATH'] ?? path.join(serverRoot, 'healthcover.db')
const SCHEMA_FILE = path.join(serverRoot, 'init.sql')

// One shared connection is enough.
export const db = new Database(DATABASE_FILE)

// Runs on start so the database needs no manual setup.
export function initialiseDatabase(): void {
  const schema = readFileSync(SCHEMA_FILE, 'utf8')
  db.exec(schema)
}
