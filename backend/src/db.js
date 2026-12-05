// SQLite storage through the sqlite module built into Node.js, so the Docker
// image needs no native packages. DB_PATH points at the Docker volume, which
// is why tickets survive container restarts and rebuilds.
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'support.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id   TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('student', 'agent', 'manager'))
  );

  CREATE TABLE IF NOT EXISTS tickets (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    subject     TEXT NOT NULL,
    category    TEXT NOT NULL,
    description TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'Open',
    student_id  TEXT NOT NULL REFERENCES users(id),
    assignee_id TEXT REFERENCES users(id),
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS comments (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id  INTEGER NOT NULL REFERENCES tickets(id),
    author_id  TEXT NOT NULL REFERENCES users(id),
    body       TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

// Stands in for the university's staff directory: the MVP has no sign-up.
const DEMO_USERS = [
  { id: 's1', name: 'Ahmad Khalil', role: 'student' },
  { id: 's2', name: 'Lina Haddad', role: 'student' },
  { id: 'a1', name: 'Sara Nasser', role: 'agent' },
  { id: 'a2', name: 'Omar Saleh', role: 'agent' },
  { id: 'm1', name: 'Rami Aziz', role: 'manager' },
];

const addUser = db.prepare('INSERT OR IGNORE INTO users (id, name, role) VALUES (?, ?, ?)');
for (const user of DEMO_USERS) addUser.run(user.id, user.name, user.role);

// Tickets are always read with the names of the student and the assignee.
const TICKET_QUERY = `
  SELECT t.*, s.name AS student_name, a.name AS assignee_name
  FROM tickets t
  JOIN users s ON s.id = t.student_id
  LEFT JOIN users a ON a.id = t.assignee_id`;

function toTicket(row) {
  return {
    id: row.id,
    code: 'TKT-' + String(row.id).padStart(4, '0'),
    subject: row.subject,
    category: row.category,
    description: row.description,
    status: row.status,
    studentId: row.student_id,
    studentName: row.student_name,
    assigneeId: row.assignee_id,
    assigneeName: row.assignee_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const selectTicket = db.prepare(`${TICKET_QUERY} WHERE t.id = ?`);

// Accepts the number (12) or the code students see (TKT-0012).
function findTicket(id) {
  const number = Number(String(id).replace(/^TKT-/i, ''));
  if (!Number.isInteger(number) || number < 1) return null;
  const row = selectTicket.get(number);
  return row ? toTicket(row) : null;
}

module.exports = { db, TICKET_QUERY, toTicket, findTicket };
