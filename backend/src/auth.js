import express from 'express';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const WEEK = 7 * 24 * 60 * 60 * 1000;
const sha = (value) => createHash('sha256').update(value).digest('hex');
const readToken = (req) => /(?:^|;\s*)session=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];
const cookie = { httpOnly: true, sameSite: 'strict', path: '/', secure: process.env.NODE_ENV === 'production' };

export function requireUser(db) {
  return (req, res, next) => {
    const token = readToken(req);
    const user = token && db.prepare(
      `SELECT users.id, users.username FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE token_hash = ? AND expires_at > ?`
    ).get(sha(token), Date.now());
    if (!user) return res.status(401).json({ error: 'Please log in.' });
    req.user = user;
    next();
  };
}

export function authRoutes(db) {
  const router = express.Router();

  function startSession(res, user, status) {
    const token = randomBytes(32).toString('hex');
    db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
      .run(sha(token), user.id, Date.now() + WEEK);
    res.cookie('session', token, { ...cookie, maxAge: WEEK });
    res.status(status).json({ username: user.username });
  }

  function credentials(body = {}) {
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const valid = /^[a-z0-9_]{3,30}$/.test(username) && password.length >= 8 && password.length <= 128;
    return valid ? { username, password } : null;
  }
  const rule = 'Username: 3-30 letters, numbers or _. Password: 8-128 characters.';

  router.post('/register', async (req, res) => {
    const input = credentials(req.body);
    if (!input) return res.status(400).json({ error: rule });
    const salt = randomBytes(16).toString('hex');
    const hash = (await derive(input.password, salt, 64)).toString('hex');
    let id;
    try {
      id = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)')
        .run(input.username, `${salt}:${hash}`).lastInsertRowid;
    } catch (err) {
      if (err.code !== 'SQLITE_CONSTRAINT_UNIQUE') throw err;
      return res.status(409).json({ error: 'That username is taken.' });
    }
    // Tasks made before login existed go to the first account.
    if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 1)
      db.prepare('UPDATE tasks SET user_id = ? WHERE user_id IS NULL').run(id);
    startSession(res, { id, username: input.username }, 201);
  });

  router.post('/login', async (req, res) => {
    const input = credentials(req.body);
    const user = input && db.prepare('SELECT * FROM users WHERE username = ?').get(input.username);
    if (user) {
      const [salt, hash] = user.password.split(':');
      const attempt = await derive(input.password, salt, 64);
      if (timingSafeEqual(attempt, Buffer.from(hash, 'hex'))) return startSession(res, user, 200);
    }
    res.status(401).json({ error: 'Wrong username or password.' });
  });

  router.get('/me', requireUser(db), (req, res) => res.json({ username: req.user.username }));

  router.post('/logout', (req, res) => {
    const token = readToken(req);
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
    res.clearCookie('session', cookie).status(204).end();
  });

  return router;
}
