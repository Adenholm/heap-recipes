<h1 align="center">Heap Recipes</h1>

<p align="center">
  A full-stack recipe manager for discovering, organizing, and sharing recipes.
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#docker">Docker</a> ·
  <a href="#api">API</a> ·
  <a href="#testing">Testing</a>
</p>

<div align="center">

[![Last Commit][last-commit-shield]][last-commit-url]
[![Repo Size][repo-size-shield]][repo-size-url]
[![Build Status][build-shield]][build-url]
[![Test Coverage][coverage-shield]][coverage-url]
[![Author1][author-shield1]][author-url1]
[![Author2][author-shield2]][author-url2]

![React][react-shield]
![TypeScript][typescript-shield]
![Vite][vite-shield]
![.NET][dotnet-shield]
![PostgreSQL][postgresql-shield]
![JWT][jwt-shield]

![Vitest][vitest-shield]
![Testing Library][testinglibrary-shield]
![Docker][docker-shield]
![GitHub Actions][githubactions-shield]
![SonarQube][sonarqube-shield]

</div>

---

Heap Recipes is developed by [Hanna Adenholm](https://github.com/adenholm) and
[Erik Persson](https://github.com/erikpersson0884).

## Features

- 🔍 Browse recipes with text search and tag filters.
- 📖 View descriptions, preparation time, servings, images, ingredients, and instructions.
- 🧩 Organize ingredients and instructions into ordered sections.
- ✏️ Signed-in users can create, edit, and delete recipes and manage tags.
- 🖼️ Signed-in users can upload recipe images, served by the API and persisted in Docker.
- 🔐 Authenticate with JWT tokens for management actions.
- 👥 Let administrators view current users and create accounts.
- 🌱 Seed example recipes automatically in the Development environment.
- 📱 Installable frontend through the Vite PWA setup.

## Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <b>Homepage</b><br>
      <sub>Browse, search by title, and filter by tags</sub><br><br>
      <img src="docs/images/homepage.png" alt="Heap Recipes homepage">
    </td>
    <td width="50%" align="center">
      <b>Recipe page</b><br>
      <sub>Details, ingredients, instructions, time, and servings</sub><br><br>
      <img src="docs/images/recipepage.png" alt="Recipe details page">
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <b>Add recipe</b><br>
      <sub>Create a recipe with image, tags, ingredients, and steps</sub><br><br>
      <img src="docs/images/addrecipepage.png" alt="Add recipe page">
    </td>
    <td width="50%" align="center">
      <b>Edit recipe</b><br>
      <sub>Update recipes and reorganize their content</sub><br><br>
      <img src="docs/images/editrecipepage.png" alt="Edit recipe page">
    </td>
  </tr>
</table>

## Technology

<details>
<summary>Full tech stack</summary>

<br>

| Area | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Router, Axios |
| Backend | ASP.NET Core 9, Entity Framework Core 9, Swagger/OpenAPI |
| Data and auth | PostgreSQL, JWT, BCrypt |
| Testing | Vitest, Testing Library, jsdom |
| Delivery | Docker, Docker Compose, GitHub Actions, SonarQube |

</details>

## Project structure

```text
.
├── client/                 # React/Vite frontend
│   ├── src/pages/          # Main, recipe, add, edit, and tag screens
│   ├── src/components/     # Shared UI components
│   └── src/service/        # API client
├── server/                 # ASP.NET Core API
│   ├── Controllers/        # Auth, recipe, tag, and image endpoints
│   ├── Data/               # EF Core context, models, seed data, migrations
│   └── Services/           # JWT, image storage, and cleanup services
├── docs/images/            # Screenshots used in this README
├── docker-compose.yml      # PostgreSQL, API, and frontend services
└── package.json            # Convenience scripts for local development
```

---

## Getting started

### Prerequisites

- Node.js 22 or newer and npm
- .NET SDK 9
- Docker Desktop or Docker Engine with Compose

### 1. Install frontend dependencies

From the repository root:

```bash
npm run setup
```

This installs the dependencies in `client/`.

### 2. Start PostgreSQL

Create a `.env` file using [.env.example](.env.example).

Create the file: `appsettings.Development.json`. Generate a unique random JWT key
of at least 32 bytes and set it locally; the API refuses to start if the key is
missing or too short.

Replace YOUR_USERNAME and A_STRONG_PASSWORD with your PostgreSQL credentials.
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=heap_recipes;Username=YOUR_USERNAME;Password=A_STRONG_PASSWORD"
  },
  "Jwt": {
    "Key": "",
    "Issuer": "HeapRecipesApi",
    "Audience": "HeapRecipesApiUsers",
    "ExpireMinutes": "60"
  }
}
```

## 4. Default user (optional)

The backend can create a default user on startup when there are no users. It is only created if both a username and a password are configured, so nothing is seeded unless you set them. The user gets the `Admin` role by default. Once a user exists, changing its credentials in the app will not recreate the configured default account.

For local development, store the credentials with [user secrets](https://learn.microsoft.com/en-us/aspnet/core/security/app-secrets) so they never end up in git. Run this from the `server` folder:

```bash
dotnet user-secrets init
dotnet user-secrets set "DefaultUser:Username" "admin"
dotnet user-secrets set "DefaultUser:Password" "pick-something-strong"
```

Start the backend and the user is created automatically. Log in with `POST /api/auth/login`.

For Docker or production, use environment variables instead (user secrets are only loaded in the `Development` environment):

```
DefaultUser__Username=admin
DefaultUser__Password=your-strong-password
```

Optionally set `DefaultUser:Role` to use a different role than `Admin`.

Where user secrets are stored on your machine:
* Windows: `%APPDATA%\Microsoft\UserSecrets\<user_secrets_id>\secrets.json`
* Linux / macOS: `~/.microsoft/usersecrets/<user_secrets_id>/secrets.json`

The `<user_secrets_id>` is the `UserSecretsId` in `server/HeapReacipesApi.csproj`. Useful commands: `dotnet user-secrets list`, `remove "Key"`, `clear`.

## Testing

The frontend uses [Vitest](https://vitest.dev/) with React Testing Library.

Run the frontend tests from the repository root:

```bash
cd client
npm test
```

Run the tests in watch mode while developing:

```bash
cd client
npm run test:watch
```

Generate an HTML, LCOV, and terminal coverage report:

```bash
cd client
npm run test:coverage
```

Frontend tests run automatically in the `Test Coverage` GitHub Actions workflow. The generated LCOV report is also supplied to the SonarQube analysis workflow.

## 5. Expose the database locally (optional)

To set up a database for development, you may create a `docker-compose.override.yml` file with the following content:
The default Compose database is intentionally on the internal Docker network. To
expose it to local .NET development, create `docker-compose.override.yml`:

```yaml
services:
  db:
    ports:
      - "127.0.0.1:5432:5432"
```

Then start the database:

```bash
docker compose up -d db
```

### 3. Configure the API

Create `server/appsettings.Development.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=heap_recipes;Username=heap_recipes;Password=change-me"
  },
  "Jwt": {
    "Key": "",
    "Issuer": "HeapRecipesApi",
    "Audience": "HeapRecipesApiUsers",
    "ExpireMinutes": "60"
  },
  "AllowedOrigins": "http://localhost:5173"
}
```

> [!WARNING]
> Generate a unique random JWT key of at least 32 bytes and set it locally; an
> empty key will cause startup to fail. Do not commit passwords or JWT keys.

### 4. Create a default user (optional)

For a local default user, use ASP.NET Core
[user secrets](https://learn.microsoft.com/en-us/aspnet/core/security/app-secrets)
from the `server/` directory:

```bash
cd server
dotnet user-secrets init
dotnet user-secrets set "DefaultUser:Username" "admin"
dotnet user-secrets set "DefaultUser:Password" "choose-a-strong-password"
dotnet user-secrets set "DefaultUser:Role" "Admin"
```

> [!NOTE]
> The default user is created once at startup, when both credentials are present.
> Changing the configured password later does not update an existing user.

### 5. Run the application

Use two terminals:

```bash
# Terminal 1
npm run server

# Terminal 2
npm run client
```

Or start both together:

```bash
npm run dev
```

| Service | URL |
| --- | --- |
| Frontend | <http://localhost:3000> |
| API | <http://localhost:5036> (HTTPS: <https://localhost:7153>) |
| Swagger | <http://localhost:3000/api/swagger> (or <http://localhost:5036/swagger> directly) |

---

## Docker

To run the complete stack, configure `.env` and start all services:

```bash
docker compose up --build
```

The frontend is available at <http://localhost:3000>, bound to the local host
only. Nginx serves the frontend and proxies `/api/` and `/uploads/` to the
backend. Swagger is disabled by default outside Development; enable it only for
trusted environments. For remote access, put a TLS-terminating reverse proxy in
front of this local-only Compose endpoint rather than publishing its HTTP port
directly. PostgreSQL data is stored in
the `postgres_data` volume and uploaded images in `recipe_uploads`.
Compose uses `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD` for both
the database and the API connection. For existing installations, ensure these
values match the initialized database; changing them does not update an
existing PostgreSQL volume.

<details>
<summary>Environment variables expected by the Compose backend</summary>

<br>

| Variable | Purpose |
| --- | --- |
| `ASPNETCORE_ENVIRONMENT` | API environment, normally `Production` |
| `JWT__Key` | Unique random JWT signing key, at least 32 bytes |
| `Jwt__Issuer` / `Jwt__Audience` | JWT validation values |
| `Jwt__ExpireMinutes` | Token lifetime in minutes |
| `AllowedOrigins` | Semicolon-separated allowed origins |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | PostgreSQL initialization and API connection |
| `Swagger__Enabled` | Enable Swagger outside Development (defaults to `false` in Compose) |

</details>

---

## API

The API is rooted at `/api`. Interactive documentation is available at
`/api/swagger` through the frontend proxy, or `/swagger` directly on the API
when Swagger is enabled.

"Authenticated; any role" means a valid JWT is required, but no specific role
is enforced. Newly registered accounts have the `User` role; the configured
default account is an `Admin` unless another role is explicitly set.

### Recipes

| Method | Endpoint | Purpose | Authentication / roles |
| --- | --- | --- | --- |
| `GET` | `/api/recipes` | List recipes | Public |
| `GET` | `/api/recipes/{id}` | Get one recipe | Public |
| `POST` | `/api/recipes` | Create a recipe | Authenticated; any role |
| `PUT` | `/api/recipes/{id}` | Update a recipe | Authenticated; any role |
| `DELETE` | `/api/recipes/{id}` | Delete a recipe | Authenticated; any role |

### Tags

| Method | Endpoint | Purpose | Authentication / roles |
| --- | --- | --- | --- |
| `GET` | `/api/tags` | List tags | Public |
| `GET` | `/api/tags/{id}` | Get one tag | Public |
| `POST` | `/api/tags` | Create a tag | Authenticated; any role |
| `PUT` | `/api/tags/{id}` | Update a tag | Authenticated; any role |
| `DELETE` | `/api/tags/{id}` | Delete a tag | Authenticated; any role |

### Images

| Method | Endpoint | Purpose | Authentication / roles |
| --- | --- | --- | --- |
| `POST` | `/api/images` | Upload an image | Authenticated; any role |

### Authentication and account

| Method | Endpoint | Purpose | Authentication / roles |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Get a JWT | Public |
| `POST` | `/api/auth/register` | Register a user | Authenticated; `Admin` role |
| `GET` | `/api/auth/me` | Get the current user | Authenticated; any role |
| `PUT` | `/api/auth/me` | Update the current user's account | Authenticated; any role |

### Health

| Method | Endpoint | Purpose | Authentication / roles |
| --- | --- | --- | --- |
| `GET` | `/health` | Health check | Public |

---

## Testing

Run the frontend test suite from the repository root:

```bash
npm test
```

Or run frontend commands directly:

```bash
cd client
npm run lint
npm test
npm run test:watch
npm run test:coverage
```

GitHub Actions runs frontend tests on pushes and pull requests, builds both
Docker images, and publishes coverage data from the `main` branch.

## Useful scripts

| Command | Description |
| --- | --- |
| `npm run client` | Start the Vite frontend |
| `npm run server` | Start the ASP.NET Core API |
| `npm run dev` | Start frontend and API together |
| `npm run setup` | Install frontend dependencies |
| `npm test` | Run frontend tests |

## Notes

> [!IMPORTANT]
> JWT keys must be at least 32 bytes for HS256, otherwise the API refuses to
> start.

- Keep JWT signing keys and database credentials outside version control.
- Database migrations are applied automatically when the API starts.
- Development startup seeds example recipes only when the database has no recipes.

Signed-in users can change their username or password from **Account settings** in the header's user menu. Their current password is required. Leave the new password fields empty to change only the username. Existing tokens remain valid until they expire, including after a password change.

# Authors


<table align="center">
  <tr>
    <td align="center">
      <a href="https://github.com/Adenholm">
        <img src="https://github.com/Adenholm.png?size=100" alt="Hanna Adenholm" width="100" height="100" />
      </a>
      <br />
      <strong><a href="https://github.com/Adenholm">Hanna Adenholm</a></strong>
      <br />
      <sub>Co-Creator &amp; Maintainer</sub>
    </td>
    <td align="center">
      <a href="https://github.com/erikpersson0884">
        <img src="https://github.com/erikpersson0884.png?size=100" alt="Erik Persson" width="100" height="100" />
      </a>
      <br />
      <strong><a href="https://github.com/erikpersson0884">Erik Persson</a></strong>
      <br />
      <sub>Co-Creator &amp; Maintainer</sub>
    </td>
  </tr>
</table>

<!-- Repo info shields -->
[last-commit-shield]: https://img.shields.io/github/last-commit/Adenholm/heap-recipes/main?style=for-the-badge&cacheSeconds=30
[last-commit-url]: https://github.com/Adenholm/heap-recipes/commits/main

[repo-size-shield]: https://img.shields.io/github/repo-size/Adenholm/heap-recipes?style=for-the-badge&cacheSeconds=60
[repo-size-url]: https://github.com/Adenholm/heap-recipes

[build-shield]: https://img.shields.io/github/actions/workflow/status/Adenholm/heap-recipes/test.yml?branch=main&style=for-the-badge
[build-url]: https://github.com/Adenholm/heap-recipes/actions

<!-- Authors -->
[author-shield1]: https://img.shields.io/badge/Author-Hanna%20Adenholm-purple?style=for-the-badge
[author-url1]: https://github.com/Adenholm

[author-shield2]: https://img.shields.io/badge/Author-Erik%20Persson-purple?style=for-the-badge
[author-url2]: https://github.com/erikpersson0884

<!-- Test coverage shield -->
[coverage-shield]: https://img.shields.io/endpoint?url=https://raw.githubusercontent.com/adenholm/heap-recipes/coverage/.github/coverage.json&style=for-the-badge&v=2
[coverage-url]: https://github.com/adenholm/heap-recipes/actions

<!-- Frameworks & languages shields -->
[react-shield]: https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black&style=for-the-badge
[typescript-shield]: https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white&style=for-the-badge
[vite-shield]: https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white&style=for-the-badge
[dotnet-shield]: https://img.shields.io/badge/.NET-512BD4?logo=dotnet&logoColor=white&style=for-the-badge
[postgresql-shield]: https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white&style=for-the-badge
[jwt-shield]: https://img.shields.io/badge/JWT-000000?logo=jsonwebtokens&logoColor=white&style=for-the-badge

<!-- Testing & delivery shields -->
[vitest-shield]: https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white&style=for-the-badge
[testinglibrary-shield]: https://img.shields.io/badge/Testing%20Library-E33332?logo=testinglibrary&logoColor=white&style=for-the-badge
[docker-shield]: https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white&style=for-the-badge
[githubactions-shield]: https://img.shields.io/badge/GitHub%20Actions-2088FF?logo=githubactions&logoColor=white&style=for-the-badge
[sonarqube-shield]: https://img.shields.io/badge/SonarQube-4E9BCD?logo=sonarqubeserver&logoColor=white&style=for-the-badge