// There is no real login in the MVP. The browser sends the id of the demo user
// chosen in the "Signed in as" menu, and the server checks it against the
// users table before applying the role rules below.
const { db, findTicket } = require('./db');

const selectUser = db.prepare('SELECT id, name, role FROM users WHERE id = ?');

function currentUser(req, res, next) {
  const user = selectUser.get(req.get('X-User-Id') || '');
  if (!user) {
    return res.status(401).json({ error: 'Choose a user in the "Signed in as" menu.' });
  }
  req.user = user;
  next();
}

function allowRoles(...roles) {
  return (req, res, next) => {
    if (roles.includes(req.user.role)) return next();
    res.status(403).json({ error: 'Your role is not allowed to do this.' });
  };
}

// Students see their own tickets, agents the tickets assigned to them,
// the manager sees everything.
function canSeeTicket(user, ticket) {
  if (user.role === 'manager') return true;
  if (user.role === 'student') return ticket.studentId === user.id;
  return ticket.assigneeId === user.id;
}

// For every route with :id. Someone else's ticket gets the same 404 as a
// missing one, so ticket numbers cannot be probed.
function loadTicket(req, res, next) {
  const ticket = findTicket(req.params.id);
  if (!ticket || !canSeeTicket(req.user, ticket)) {
    return res.status(404).json({ error: 'Ticket not found.' });
  }
  req.ticket = ticket;
  next();
}

module.exports = { currentUser, allowRoles, canSeeTicket, loadTicket };
