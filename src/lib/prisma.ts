import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaUrl: string | undefined;
};

let client: PrismaClient | undefined;

function getClient() {
  if (client) return client;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  // Bump the suffix when the schema changes, so dev picks up the new client.
  const cacheKey = `${url}#world`;

  if (globalForPrisma.prisma && globalForPrisma.prismaUrl !== cacheKey) {
    void globalForPrisma.prisma.$disconnect();
    globalForPrisma.prisma = undefined;
  }

  client = globalForPrisma.prisma ?? new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
    globalForPrisma.prismaUrl = cacheKey;
  }
  return client;
}

// Created on first use. Next.js can load server action modules, which import
// this file, in a validation environment without DATABASE_URL.
export const prisma = new Proxy({} as PrismaClient, {
  get(_, key) {
    const target = getClient();
    const value = Reflect.get(target, key, target);
    return typeof value === "function" ? value.bind(target) : value;
  },
});
