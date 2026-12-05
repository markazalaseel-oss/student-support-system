// Ticket submission (Jira epic "Ticket Submission"): students create tickets,
// and each role lists and opens the tickets it is allowed to see.
const express = require('express');
const { db, TICKET_QUERY, toTicket, findTicket } = require('../db');
const { allowRoles, loadTicket } = require('../auth');

const CATEGORIES = ['Technical', 'Registration', 'Exams & grades', 'Financial', 'Other'];
const MAX_SUBJECT = 120;
const MAX_DESCRIPTION = 5000;

const router = express.Router();

const NEWEST_FIRST = 'ORDER BY t.updated_at DESC, t.id DESC';
const listAll = db.prepare(`${TICKET_QUERY} ${NEWEST_FIRST}`);
const listByStudent = db.prepare(`${TICKET_QUERY} WHERE t.student_id = ? ${NEWEST_FIRST}`);
const listByAssignee = db.prepare(`${TICKET_QUERY} WHERE t.assignee_id = ? ${NEWEST_FIRST}`);
const insertTicket = db.prepare(`
  INSERT INTO tickets (subject, category, description, student_id, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?)`);

router.get('/categories', (req, res) => res.json(CATEGORIES));

router.get('/', (req, res) => {
  const { id, role } = req.user;
  const rows =
    role === 'manager' ? listAll.all()
    : role === 'student' ? listByStudent.all(id)
    : listByAssignee.all(id);
  res.json(rows.map(toTicket));
});

router.post('/', allowRoles('student'), (req, res) => {
  const subject = String(req.body?.subject ?? '').trim();
  const category = String(req.body?.category ?? '');
  const description = String(req.body?.description ?? '').trim();

  const problems = [];
  if (!subject) problems.push('Subject is required.');
  else if (subject.length > MAX_SUBJECT) problems.push(`Subject must be at most ${MAX_SUBJECT} characters.`);
  if (!CATEGORIES.includes(category)) problems.push('Choose one of the listed categories.');
  if (!description) problems.push('Description is required.');
  else if (description.length > MAX_DESCRIPTION) problems.push(`Description must be at most ${MAX_DESCRIPTION} characters.`);
  if (problems.length) return res.status(400).json({ error: problems.join(' ') });

  const now = new Date().toISOString();
  const { lastInsertRowid } = insertTicket.run(subject, category, description, req.user.id, now, now);
  res.status(201).json(findTicket(lastInsertRowid));
});

router.get('/:id', loadTicket, (req, res) => res.json(req.ticket));

module.exports = router;
