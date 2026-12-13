#  FinanceTracker

**A local-development personal finance tracker.**

Ledgerly is a full-stack web application for recording income and expenses, organizing transactions, and planning monthly budgets. The React client talks to an Express API, which stores user-owned finance data in PostgreSQL through Prisma.

> **Project status:** Core account, transaction, category, budget, and analytics flows are implemented. The app is a development project, not a production-ready financial service. It does not connect to banks, process payments, or provide financial advice.

## What you can do

- Register and sign in with a username and password.
- Review monthly income, expenses, net cash flow, recent transactions, and budget use on the dashboard.
- Create, edit, filter, sort, paginate, and delete transactions; export the visible transaction page as CSV.
- Organize transactions into income and expense categories.
- Set monthly income and savings targets and category spending budgets.
- Review actual spending against budgets and see upcoming dated expenses.
- View monthly analytics and use budget suggestions as a starting point for planning.

New passwords must be at least eight characters. Usernames are trimmed and stored in lowercase.

## Run the application

### Requirements

- Node.js `20.19+` or `22.12+`
- npm
- A running PostgreSQL server and a database role with permission to manage the app's schema

### 1. Install dependencies

From the project root:

```bash
npm ci
npm --prefix server ci
npm --prefix client ci
```

### 2. Configure PostgreSQL

Copy the server template to `server/.env`. The API and Prisma load settings from that file:

```bash
cp server/.env.example server/.env
```

Edit `server/.env`. Set `DATABASE_URL` to your PostgreSQL database and replace the example `JWT_SECRET` with a long, random value. For example:

```env
DATABASE_URL="postgresql://finance_user:YOUR_DATABASE_PASSWORD@localhost:5432/finance_tracker?schema=public"
JWT_SECRET="replace-with-a-long-random-secret"
CLIENT_URL="http://localhost:5173"
PORT=5000
```

Replace the placeholder password with the password for that PostgreSQL role. URL-encode special characters in the password. For migrations and seeding, use a role that owns the database/schema and its tables; ordinary API access also requires the appropriate table permissions.

For a new local database on Linux, you can create a dedicated role and database with:

```bash
sudo -u postgres createuser --login --pwprompt finance_user
sudo -u postgres createdb --owner=finance_user finance_tracker
```

Run these commands only if the role and database do not already exist. If you have an existing database, do not recreate it; instead make sure your configured database role has the needed permissions.

### 3. Apply migrations

Run these commands from the project root:

```bash
cd server
npx prisma migrate deploy
npx prisma generate
cd ..
```

Migrations create and update the database tables to match the Prisma schema. The database must already exist, and `server/.env` must contain a working `DATABASE_URL`.

### 4. Start the app

From the project root:

```bash
npm run dev
```

Open **http://localhost:5173**. The API runs at **http://localhost:5000** by default. Check that the API is responding at [http://localhost:5000/api/health](http://localhost:5000/api/health); it should return:

```json
{ "status": "ok" }
```

Keep the terminal open while using the app. Press `Ctrl+C` there to stop both development processes.

### 5. Create an account or use the demo

To create your own account, open **http://localhost:5173/register** and choose a username and password. Then sign in with the same credentials.

To use the demo account, first seed the configured database:

```bash
npm --prefix server run prisma:seed
```

Then sign in with:

| Username | Password |
| --- | --- |
| `demo` | `secret123` |

**Seeding deletes existing users and finance records in the configured database before adding the sample data.** Only seed a disposable development database. The root package does not define `npm run prisma:seed`; use the command above, or run `npm run prisma:seed` from inside `server/`.

## How the project is organized

```text
client/
├── index.html                  # Browser page and React mount point
└── src/
    ├── main.jsx                # Starts React and renders App
    ├── App.jsx                 # Authentication state and route definitions
    ├── App.css                 # Application layout and component styles
    ├── components/             # Shared icons, charts, cards, and workspace layout
    ├── pages/                  # Authentication, dashboard, transactions, categories, budgets
    ├── repositories/           # Browser HTTP requests
    ├── services/               # API wrapper and budget suggestion rules
    └── utils/                  # Date and money formatting helpers

server/
├── src/
│   ├── app.js                  # Express middleware and route registration
│   ├── server.js               # Starts the API process
│   ├── routes/                 # HTTP endpoints
│   ├── controllers/            # Connect HTTP requests to services
│   ├── middleware/             # JWT authentication and error responses
│   ├── services/               # Validation and finance business rules
│   ├── repositories/           # Prisma database queries
│   └── lib/prisma.js           # Shared Prisma client
├── prisma/
│   ├── schema.prisma           # Database models and relations
│   ├── migrations/             # Versioned database changes
│   └── seed.js                 # Destructive local demo-data seeder
└── tests/                      # API integration and validation tests
```

### Request flow

```text
React page
  → client API service and HTTP repository
  → Express route and middleware
  → controller
  → service (validation and business rules)
  → repository
  → Prisma and PostgreSQL
  → JSON response back to the page
```

The client stores the signed-in JWT in browser local storage and sends it as a bearer token on protected API requests. The server verifies the token in authentication middleware, then services use the authenticated user ID to scope database queries.

## API overview

The default API base URL is `http://localhost:5000/api`. The health and authentication endpoints are public; finance endpoints require an `Authorization: Bearer <token>` header.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | API health check |
| `POST` | `/auth/register` | Create an account |
| `POST` | `/auth/login` | Sign in and receive a JWT |
| `POST` | `/auth/logout` | Confirm client-side logout |
| `GET` | `/auth/me` | Get the current account |
| `GET`, `POST` | `/transactions` | List or create transactions |
| `GET`, `PATCH`, `DELETE` | `/transactions/:id` | Read, update, or delete a transaction |
| `GET`, `POST` | `/categories` | List or create categories |
| `PATCH`, `DELETE` | `/categories/:id` | Update or delete a category |
| `GET`, `POST` | `/budgets` | List or create category budgets |
| `PATCH`, `DELETE` | `/budgets/:id` | Update or delete a category budget |
| `GET` | `/budgets/planner?year=YYYY&month=M` | Get the monthly budget plan and actuals |
| `PUT` | `/budgets/monthly` | Save monthly income and savings targets |
| `GET` | `/analytics/monthly?year=YYYY&month=M` | Get monthly cash-flow and category analytics |

Transaction list requests support filtering, sorting, and pagination. Page size is capped at 100. Authentication attempts are limited to 10 per IP address per 15-minute window.

Example login request (the demo account exists only after seeding):

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"demo","password":"secret123"}'
```

Use the returned token as `Authorization: Bearer <token>` when calling a protected endpoint.

## Database model

Prisma defines these models:

- **User** — account and owner of its finance records.
- **Category** — income or expense category owned by a user.
- **Transaction** — dated income or expense linked to a user and category.
- **Budget** — amount allocated to one category for a particular month.
- **MonthlyBudget** — monthly income and savings targets.

Money fields use PostgreSQL decimal types. User-owned records are isolated by user ID; database relations enforce ownership and deletion rules.

## Useful commands

Run root commands from the project root:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the API and frontend |
| `npm run backend` | Start only the API |
| `npm run frontend` | Start only the Vite frontend |
| `npm --prefix client run build` | Build the frontend for production |
| `npm --prefix client run lint` | Lint the frontend |
| `npm --prefix server run lint` | Lint the backend |
| `npm --prefix server test` | Run backend tests |
| `npm --prefix server run test:coverage` | Run backend tests with coverage |
| `npm --prefix server run prisma:generate` | Generate Prisma Client |
| `npm --prefix server run prisma:seed` | Replace local data with demo data |

Use `npx prisma migrate deploy` from `server/` to apply the existing migration files. `npm run prisma:migrate` creates a development migration; it is not a replacement for applying committed migrations.

## Tests and current development notes

The backend tests include both API integration tests and validation tests. The integration suites connect to the database in `server/.env` and delete records during setup/cleanup. Configure a **separate disposable test database** before running the full suite; do not point tests at a database containing data you want to keep.

The production client build succeeds. The current client lint command still reports React Hook effect/dependency findings in the budget, category, and transaction pages; the frontend lint check is not yet clean.

## Troubleshooting

### `Environment variable not found: DATABASE_URL`

Prisma does not load `.env.example` automatically. Copy it to `server/.env`, edit the actual connection string, then run Prisma commands from the project root with the `--prefix server` form shown above.

### `permission denied for table` or migration errors

Use a role that owns the app's database objects when applying migrations; ordinary grants may not allow schema changes. If an existing database's tables belong to another role, connect as that owner or have a PostgreSQL administrator correct ownership. Seeding does not apply migrations and deletes data.

### Vite reports another process on port 5173

The frontend is already running. Reuse the open page, stop the existing development process with `Ctrl+C` in its terminal, or start only the API with `npm run backend` from the project root.

### The page loads but API requests fail

Confirm the API is running, check `/api/health`, and make sure `CLIENT_URL` in `server/.env` matches the frontend origin. If you changed the API port, update the frontend's `VITE_API_URL` in `client/.env` and restart Vite.

## Security notes

- Keep `server/.env` and `client/.env` private; never commit credentials or tokens.
- Use a unique, long `JWT_SECRET` outside local development.
- Demo credentials are public and must not be used for real financial information.
- Passwords are hashed with bcrypt. JWTs expire after seven days.
- The app is not security-audited or certified for regulatory compliance. Use appropriate security reviews, backups, TLS, and secret management before any public deployment.
