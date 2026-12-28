import 'dotenv/config';
import { createApp } from './app.js';
import { createDb } from './db.js';

const port = process.env.PORT || 4000;
const db = createDb(process.env.DB_FILE || 'tasks.db');
createApp(db).listen(port, () => console.log(`API running on http://localhost:${port}`));
