# Student Support Ticket System

MVP for the University Student Support Office. Students submit questions as tickets,
a support manager assigns each ticket to an agent, and the student can always see who
owns the ticket and what state it is in.

Team 2: Jamal Alrefai (Product Owner), Hamza Alayoubi (Scrum Master, Developer),
Ammar (Developer). Work is planned in Jira under the project key `SST`; every commit
message starts with the Jira work item it belongs to.

## MVP features

| Feature | Jira epic | What it does |
| --- | --- | --- |
| Ticket submission | Ticket Submission | Student enters subject, category and description and receives a unique ticket ID |
| Status tracking & assignment | Status Tracking & Assignment | Manager assigns tickets to agents; agents move tickets through Open, In Progress, Resolved, Closed; students see status and owner |
| Communication thread | Communication Thread | Student and staff exchange messages inside the ticket |

Out of scope for this release: analytics and reports, mobile app, email, chatbot.

## Running it with Docker

The only requirement is [Docker Desktop](https://www.docker.com/products/docker-desktop/).
Node.js does not need to be installed.

```
git clone https://github.com/markazalaseel-oss/student-support-system.git
cd student-support-system
docker compose up --build
```

Open http://localhost:8080 and use the "Signed in as" menu to switch between the demo
users (two students, two agents, one manager).

| Command | What it does |
| --- | --- |
| `docker compose up --build -d` | Build the images and start both containers in the background |
| `docker compose ps` | Show the containers and whether the backend is healthy |
| `docker compose logs backend` | Show the API's output |
| `docker compose restart` | Restart the containers; tickets are kept |
| `docker compose down` | Stop and remove the containers; tickets are kept in the volume |
| `docker compose down -v` | Also delete the volume, which erases all tickets |

## How it is built

```
compose.yaml        two services and one volume
backend/            Node.js 22, Express, SQLite (node:sqlite)
  Dockerfile
  src/server.js     app setup and router mounting
  src/db.js         schema, demo users, ticket queries
  src/auth.js       demo sign-in and who may see which ticket
  src/routes/       one router per Jira epic
frontend/           HTML, CSS, JavaScript served by nginx
  Dockerfile
  nginx.conf        serves the pages and forwards /api to the backend
  js/               api.js and app.js (shell), one file per feature
```

The browser only talks to the frontend container on port 8080. nginx passes every
`/api` request to the `backend` service, so the frontend never needs to know the
backend's address. The SQLite file is stored at `/data/support.db` on the
`support-data` volume, which is why data survives restarts and rebuilds.

### API

Every `/api/tickets` request needs an `X-User-Id` header with a demo user's id.

| Method and path | Who | Purpose |
| --- | --- | --- |
| `GET /api/health` | anyone | Health check used by Docker |
| `GET /api/users` | anyone | Demo users for the "Signed in as" menu |
| `GET /api/tickets/categories` | signed in | Ticket categories |
| `GET /api/tickets` | signed in | Own tickets (student), assigned tickets (agent), all tickets (manager) |
| `POST /api/tickets` | student | Create a ticket |
| `GET /api/tickets/:id` | signed in | One ticket, if the user may see it |
| `PATCH /api/tickets/:id/status` | agent, manager | Change the status |
| `PATCH /api/tickets/:id/assignee` | manager | Assign to an agent, or `null` to unassign |
| `GET /api/tickets/:id/comments` | signed in | Messages on the ticket |
| `POST /api/tickets/:id/comments` | signed in | Add a message (not on closed tickets) |

## Known limits

- There is no real login; the user menu simulates the three roles.
- The demo users are created by the backend on first start and cannot be edited
  from the interface.
