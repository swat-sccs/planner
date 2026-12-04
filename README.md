<div align="center">

<img style="display:block; margin-left:auto; margin-right:auto; align:center;" src="./public/logo/logo.png" width="300" height="300"/>

<h1 style="text-align:center"> SCCS Course Planner</h1>

<p  style="text-align:center"> The SCCS Course Planner is an all in one solution for planning your classes at Swarthmore College!</p>

![repo_last_commit]
[![License][repo_license_img]][repo_license_url]
![repo_size]
![build_status]

<p>Looking to plan your classes? <a href="https://plan.sccs.swarthmore.edu/">Visit the live site!</a></p>
</div>

![Light Mode Image](public/SCCS&#32;Course&#32;Planner&#32;-&#32;Light.jpeg)  |  ![](public/SCCS&#32;Course&#32;Planner-Dark.jpeg)
:-------------------------:|:-------------------------:




## 🏁 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/en) 20.9 or newer
- [Docker](https://docs.docker.com/engine/install/)
- [Go](https://go.dev/dl/) (only to run the scraper)

### Setup

```bash
git clone --recursive https://github.com/swat-sccs/planner.git
cd planner
npm ci
```

Create `.env` in the project root:

```bash
DATABASE_URL="postgresql://postgres:example@localhost:5432/planner_db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET=""
KEYCLOAK_ID=""
KEYCLOAK_SECRET=""
KEYCLOAK_ISSUER=""
```

Generate `NEXTAUTH_SECRET` with `openssl rand -base64 32`; the `KEYCLOAK_*` values come from the Keycloak client.

### Run the development server

```bash
docker compose -f docker-compose.debug.yml up -d planner-db-dev
npx prisma migrate deploy
npm run dev
```

Or run everything in Docker with `docker compose -f docker-compose.debug.yml up -d`.

Head on over to http://localhost:3000. `npx prisma studio` lets you browse the database.

### Load course data

Create `swatscraper/.env`:

```bash
HOST=localhost
SQL_USER=postgres
PASS=example
DBNAME=planner_db
OPMODE=DEV
```

Then run the scraper (it defaults to the term currently published on the course schedule):

```bash
cd swatscraper
go run . # or: go run . -semester=fall -year=2026
```

### Checks

```bash
npm run lint
npm run typecheck
npm run build
```

## 📡 Technologies in Use

- [Next.js 16](https://nextjs.org/docs)
- [HeroUI v2](https://v2.heroui.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Tailwind Variants](https://tailwind-variants.org)
- [TypeScript](https://www.typescriptlang.org/)
- [Framer Motion](https://www.framer.com/motion/)
- [next-themes](https://github.com/pacocoursey/next-themes)
- [Golang](https://go.dev/)

## License

Licensed under the [MIT license](https://github.com/swat-sccs/planner/blob/main/LICENSE).

<!---vars-->

[repo_license_img]: https://img.shields.io/badge/license-Mit-red?style=for-the-badge&logo=none
[repo_license_url]: https://github.com/swat-sccs/planner?tab=MIT-1-ov-file#readme
[repo_last_commit]: https://img.shields.io/github/last-commit/swat-sccs/planner?style=for-the-badge&link=https%3A%2F%2Fgithub.com%2Fswat-sccs%2Fplanner&color=%2343AA8B
[build_status]: https://img.shields.io/github/check-runs/swat-sccs/planner/main?style=for-the-badge&label=Build&color=%2343AA8B
[repo_size]: https://img.shields.io/github/repo-size/swat-sccs/planner?style=for-the-badge
