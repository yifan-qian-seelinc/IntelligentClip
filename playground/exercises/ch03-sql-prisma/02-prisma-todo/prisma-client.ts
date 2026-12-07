import { PrismaPg } from "@prisma/adapter-pg"

import { databaseUrl } from "./database-url"
import { PrismaClient } from "./generated/client"

export function createPrismaClient(url = databaseUrl()): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) })
}
