# ShopWave – E-Commerce Platform

ShopWave is a full-stack e-commerce demonstration built with HTML, CSS, JavaScript, Node.js, Express, and SQLite.

## Features

- User registration and login
- JWT-based authentication
- Product browsing and product details
- Shopping cart management
- Checkout and order management
- Admin-protected user and product operations
- SQLite database initialization and sample product catalogue

## Tech stack

- **Frontend:** HTML5, CSS3, vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Database:** SQLite using Node's built-in `node:sqlite` API
- **Authentication:** JSON Web Tokens and bcryptjs

> This is a vanilla JavaScript + SQLite project, not a MERN application (it does not use React or MongoDB).

## Requirements

- Node.js 22.5 or newer (the project uses Node's built-in `node:sqlite` API)
- npm

## Setup

1. Clone this repository and open the project folder.
2. Create your local environment file:

   ```bash
   cd backend
   cp .env.example .env
   ```

   On Windows Command Prompt, use `copy .env.example .env` instead.

3. Edit `backend/.env` and set `JWT_SECRET` to a unique random value of at least 32 characters. Do not commit this file.
4. Install dependencies and start the server:

   ```bash
   npm install
   npm run dev
   ```

5. Open [http://localhost:5000](http://localhost:5000).
6. Check the API health endpoint at [http://localhost:5000/api/health](http://localhost:5000/api/health).

The SQLite database is created locally on first startup and is intentionally excluded from version control. Sample catalogue data is seeded automatically. No default login credentials are included. Register a customer account through the application. To provision an admin account on a fresh database, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` before the first startup.

## Project structure

```text
ShopWave/
├── backend/
│   ├── config/
│   │   └── loadEnv.js
│   ├── middleware/
│   ├── routes/
│   ├── uploads/
│   ├── .env.example
│   ├── database.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── css/
│   ├── js/
│   └── index.html
├── .gitignore
└── README.md
```

## Security notes

- Keep `backend/.env` private; never commit real secrets.
- Use a unique, strong `JWT_SECRET` in every environment.
- The local SQLite database and its WAL files are ignored by Git.
- The development database viewer endpoints have been removed.
- Use HTTPS and review CORS settings before deploying to production.

## Author

Pranav Mistry
