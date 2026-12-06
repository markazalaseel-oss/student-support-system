// Status tracking & assignment (Jira epic "Status Tracking & Assignment"): the
// manager assigns tickets to agents, and agents move them through the statuses.
const express = require('express');
const { db, findTicket } = require('../db');
const { allowRoles, loadTicket } = require('../auth');

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

const router = express.Router();

const selectAgent = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'agent'");
const updateStatus = db.prepare('UPDATE tickets SET status = ?, updated_at = ? WHERE id = ?');
const updateAssignee = db.prepare('UPDATE tickets SET assignee_id = ?, updated_at = ? WHERE id = ?');

// loadTicket runs first, so an agent can only change tickets assigned to them.
router.patch('/:id/status', loadTicket, allowRoles('agent', 'manager'), (req, res) => {
  const status = req.body?.status;
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ error: `Status must be one of: ${STATUSES.join(', ')}.` });
  }
  updateStatus.run(status, new Date().toISOString(), req.ticket.id);
  res.json(findTicket(req.ticket.id));
});

// agentId null takes the ticket back into the unassigned list.
router.patch('/:id/assignee', loadTicket, allowRoles('manager'), (req, res) => {
  const agentId = req.body?.agentId ?? null;
  if (agentId !== null && !selectAgent.get(String(agentId))) {
    return res.status(400).json({ error: 'Choose one of the support agents.' });
  }
  updateAssignee.run(agentId, new Date().toISOString(), req.ticket.id);
  res.json(findTicket(req.ticket.id));
});

module.exports = router;
