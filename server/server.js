import http from 'node:http';
import { env } from './src/config/env.js';
import { connectDatabase } from './src/config/db.js';
import { createApp } from './src/app.js';
import { initSocket } from './src/socket/index.js';

async function main() {
  await connectDatabase();

  let socketEmitter;
  const app = createApp({
    emitMessage: (msg) => socketEmitter?.emitMessage(msg),
    emitDelete: (msgId) => socketEmitter?.emitDelete(msgId),
  });

  const server = http.createServer(app);
  socketEmitter = initSocket(server);

  server.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
  });
}

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
