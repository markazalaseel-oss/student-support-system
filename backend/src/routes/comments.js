// Communication thread (Jira epic "Communication Thread"): the student and the
// staff who can see a ticket exchange messages inside it.
const express = require('express');
const { db } = require('../db');
const { loadTicket } = require('../auth');

const MAX_MESSAGE = 2000;

const router = express.Router();

const COMMENT_QUERY = `
  SELECT c.id, c.ticket_id, c.body, c.created_at,
         u.id AS author_id, u.name AS author_name, u.role AS author_role
  FROM comments c
  JOIN users u ON u.id = c.author_id`;

const listComments = db.prepare(`${COMMENT_QUERY} WHERE c.ticket_id = ? ORDER BY c.id`);
const selectComment = db.prepare(`${COMMENT_QUERY} WHERE c.id = ?`);
const insertComment = db.prepare(
  'INSERT INTO comments (ticket_id, author_id, body, created_at) VALUES (?, ?, ?, ?)');
const touchTicket = db.prepare('UPDATE tickets SET updated_at = ? WHERE id = ?');

function toComment(row) {
  return {
    id: row.id,
    ticketId: row.ticket_id,
    body: row.body,
    authorId: row.author_id,
    authorName: row.author_name,
    authorRole: row.author_role,
    createdAt: row.created_at,
  };
}

router.get('/:id/comments', loadTicket, (req, res) => {
  res.json(listComments.all(req.ticket.id).map(toComment));
});

router.post('/:id/comments', loadTicket, (req, res) => {
  if (req.ticket.status === 'Closed') {
    return res.status(409).json({ error: 'This ticket is closed, so no new messages can be added.' });
  }

  const body = String(req.body?.body ?? '').trim();
  if (!body) return res.status(400).json({ error: 'The message is empty.' });
  if (body.length > MAX_MESSAGE) {
    return res.status(400).json({ error: `A message can be at most ${MAX_MESSAGE} characters.` });
  }

  const now = new Date().toISOString();
  const { lastInsertRowid } = insertComment.run(req.ticket.id, req.user.id, body, now);
  // A new message counts as activity, so the ticket moves to the top of the lists.
  touchTicket.run(now, req.ticket.id);
  res.status(201).json(toComment(selectComment.get(lastInsertRowid)));
});

module.exports = router;
