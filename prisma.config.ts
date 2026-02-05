import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL,
  },
  // migration datasource is configured in prisma/schema.prisma; remove
  // unsupported `migrate` property to satisfy PrismaConfig type
});
