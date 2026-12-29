import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createDb } from './db.js';

const port = process.env.PORT || 4000;
const staticDir = process.env.NODE_ENV === 'production'
  ? fileURLToPath(new URL('../../frontend/dist/', import.meta.url))
  : undefined;
const db = createDb(process.env.DB_FILE || 'tasks.db');
createApp(db, { staticDir }).listen(port, () => console.log(`TaskFlow listening on port ${port}`));
