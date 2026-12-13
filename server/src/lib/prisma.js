/*
 * Shared database client.
 *
 * Every repository imports this single PrismaClient instance. Keeping one
 * client avoids making a new database connection for every request. Repositories
 * translate service requests into Prisma calls; this module does not contain
 * application rules or expose a separate transaction boundary.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default prisma;
