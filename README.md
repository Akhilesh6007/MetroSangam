# MetroSangam

MetroSangam is a Delhi Metro trip-planning and commuter-coordination platform. It will bring route discovery, scheduled trips, commuter matching, rider communication, profiles and notifications into one focused experience.

Phase 1 establishes the repository architecture, backend configuration foundation and a responsive React landing page. The backend is intentionally **not yet runnable**; its server, database and API implementation begin in Phase 2.

## Core features

- Delhi Metro route planning
- Commuter trip creation and matching
- Join requests and accepted-rider chat
- User profiles and journey notifications

The current landing page previews these planned capabilities without presenting them as working features.

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router, Axios |
| Backend (planned) | Node.js, Express, MongoDB, Mongoose |
| APIs and auth (planned) | REST, GraphQL, JWT, bcryptjs |
| Future platform services | Redis, Server-Sent Events, Web Push |

## Architecture

The repository keeps frontend and backend dependencies isolated. `Frontend/MetroSangam` contains the browser application; `Backend` contains the future Node service boundary and its domain-oriented folders. There is deliberately no root npm package.

```text
MetroSangam/
├── .github/workflows/
├── Backend/
│   ├── src/
│   │   ├── config/database/
│   │   ├── controllers/
│   │   ├── data/
│   │   ├── graphql/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   └── utils/
│   ├── test/
│   ├── .env.example
│   └── package.json
├── Frontend/MetroSangam/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── pages/
│   │   └── routes/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 20.19 or newer (Node.js 22 LTS is recommended)
- npm 10 or newer
- Git
- MongoDB will be required beginning in Phase 2

## Frontend installation

From the repository root:

```bash
cd Frontend/MetroSangam
npm install
npm run dev
```

Vite normally serves the application at `http://localhost:5173` and prints the actual URL in the terminal. Use `npm run lint` for static analysis and `npm run build` for a production build.

## Environment variables

Example files are safe to commit. Create local, ignored copies before adding values:

```bash
cp Frontend/MetroSangam/.env.example Frontend/MetroSangam/.env
cp Backend/.env.example Backend/.env
```

The frontend example defines `VITE_API_URL`. Backend variables document the future port, database URI, JWT secrets and allowed frontend origin. Never commit `.env` files or real credentials.

## Local development

Phase 1 supports frontend development only:

```bash
cd Frontend/MetroSangam
npm install
npm run dev
```

The buttons for routes, matching and accounts intentionally display a “coming in a future phase” message. No fake authentication, trip data or API is included.

## Current status

- Complete: repository structure and ignore rules
- Complete: backend npm metadata and environment contract
- Complete: React/Vite/Tailwind frontend foundation
- Complete: responsive MetroSangam landing page
- Not implemented by design: backend server, database, authentication, REST and GraphQL APIs

## Next phases

Phase 2 will add the Node.js and Express application, API configuration, health/error middleware and the MongoDB/Mongoose connection. Later phases will implement authentication, route planning, trips, matching, chat and notifications.

