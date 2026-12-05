// Entry point of the API. Each Jira epic has its own router under routes/,
// so team members can work on separate files without conflicts.
const express = require('express');
const { currentUser } = require('./auth');

const app = express();
app.use(express.json({ limit: '100kb' }));

// Polled by the health check in compose.yaml; the frontend waits for it.
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/users', require('./routes/users'));
app.use(
  '/api/tickets',
  currentUser,
  require('./routes/tickets'),
  require('./routes/comments'),
  require('./routes/tracking'),
);

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body is not valid JSON.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, () => console.log(`API listening on port ${port}`));

// "docker compose stop" sends SIGTERM. Without this handler Node ignores it
// as PID 1 and Docker waits 10 seconds before killing the container.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
