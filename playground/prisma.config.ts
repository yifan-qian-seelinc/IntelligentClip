import { defineConfig } from "prisma/config"

import { databaseUrl } from "./exercises/ch03-sql-prisma/02-prisma-todo/database-url"

export default defineConfig({
  schema: "exercises/ch03-sql-prisma/02-prisma-todo/prisma/schema.prisma",
  migrations: { path: "exercises/ch03-sql-prisma/02-prisma-todo/prisma/migrations" },
  datasource: { url: databaseUrl() }
})
