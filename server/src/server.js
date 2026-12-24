import { app } from './app.js';
import { config } from './config.js';
import { prisma } from './utils/prisma.js';

const server = app.listen(config.port, (error) => {
  if (error) throw error;
  console.log(`Nexus HRM API listening on http://localhost:${config.port}`);
});

function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
