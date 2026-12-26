[![og:image](./apps/next/public/og-image.png)](https://quenti.io)

The open-source Quizlet alternative.

## The Stack

- [Next.js](https://nextjs.org)
- [tRPC](https://trpc.io)
- [NextAuth](https://next-auth.js.org)
- [Prisma](https://prisma.io)
- [Chakra UI](https://chakra-ui.com)
- [MySQL](http://mysql.org/)
- [Zustand](https://github.com/pmndrs/zustand)
- [ClickHouse](https://clickhouse.tech/)

## Running Locally

Get up and running by following these steps.

### Prerequisites

- Node.js 18.x
- MySQL
- Bun
- Docker and docker-compose _(recommended)_

### Setup

1. Clone the repo

   ```sh
   git clone https://github.com/quenti-io/quenti
   ```

2. Go to the project folder

   ```sh
   cd quenti
   ```

3. Install dependencies with bun

   ```sh
   bun i
   ```

4. Set up the `.env` file

   - Copy `.env.example` to `.env`
   - Use `openssl rand -base64 32` to generate a key for `NEXTAUTH_SECRET` and set it as the value in `.env`
   - Use `openssl rand -base64 24` to generate a key for `QUENTI_ENCRYPTION_KEY` and set it as the value in `.env`

5. Start up a local MySQL database with

   ```sh
   docker-compose -f docker-compose.mysql.yml up
   ```

6. Push schema changes and generate the Prisma client

   ```sh
   bun prisma db:push
   ```

7. Create the default user, `eloi`, and print its generated password
   ```sh
   bun --env-file=.env packages/prisma/bootstrap.ts
   ```

### Running

Start a development server with

```sh
bun dev
```

or create and start a production build with

```
bun run build
bun start
```

Navigate to http://localhost:3000 and Quenti should be up and running!
