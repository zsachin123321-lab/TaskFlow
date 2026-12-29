import express from 'express';
import path from 'node:path';
import { authRoutes, requireUser } from './auth.js';
import { STATUSES, validateTask } from './validate.js';

const SORTS = {
  newest: 'created_at DESC, id DESC',
  oldest: 'created_at ASC, id ASC',
  due: 'due_date IS NULL, due_date ASC, id DESC',
  title: 'title COLLATE NOCASE ASC, id ASC'
};

export function createApp(db, { staticDir } = {}) {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes(db));
  app.use('/api/tasks', requireUser(db));

  app.param('id', (req, res, next, id) => {
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))
      return res.status(400).json({ error: 'Task ID must be a positive integer.' });
    next();
  });

  const find = (id, userId) =>
    db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(id, userId);
  const notFound = (res) => res.status(404).json({ error: 'Task not found.' });
  const invalid = (res, errors) =>
    res.status(400).json({ error: Object.values(errors).join(' '), fields: errors });

  app.get('/api/tasks', (req, res) => {
    const { search = '', status = '', sort = 'newest', page, limit } = req.query;
    if (!Object.hasOwn(SORTS, sort)) return invalid(res, { sort: 'Unknown sort option.' });
    const paged = page !== undefined || limit !== undefined;
    const pageNo = Number(page ?? 1);
    const size = Number(limit ?? 5);
    if (paged && (!Number.isSafeInteger(pageNo) || pageNo < 1 || !Number.isInteger(size) || size < 1 || size > 100))
      return invalid(res, { page: 'Page must be 1 or more and limit must be 1 to 100.' });
    if (typeof search !== 'string' || typeof status !== 'string') return invalid(res, { query: 'Search and status must be strings.' });
    if (status && !STATUSES.includes(status)) return invalid(res, { status: 'Unknown status.' });
    const like = `%${String(search).replace(/[\\%_]/g, '\\$&')}%`;
    const where = `WHERE user_id = ? AND title LIKE ? ESCAPE '\\' AND (? = '' OR status = ?)`;
    const args = [req.user.id, like, status, status];
    const { total } = db.prepare(`SELECT COUNT(*) AS total FROM tasks ${where}`).get(...args);
    const rows = db.prepare(
      `SELECT * FROM tasks ${where} ORDER BY ${SORTS[sort]}${paged ? ' LIMIT ? OFFSET ?' : ''}`
    ).all(...args, ...(paged ? [size, (pageNo - 1) * size] : []));
    res.set('X-Total-Count', String(total));
    res.json(rows);
  });

  app.get('/api/tasks/:id', (req, res) => {
    const task = find(req.params.id, req.user.id);
    return task ? res.json(task) : notFound(res);
  });

  app.post('/api/tasks', (req, res) => {
    const { errors, task } = validateTask(req.body);
    if (Object.keys(errors).length) return invalid(res, errors);
    const now = new Date().toISOString();
    const { lastInsertRowid } = db.prepare(
      `INSERT INTO tasks (title, description, status, due_date, created_at, updated_at, user_id)
       VALUES (@title, @description, @status, @due_date, @now, @now, @userId)`
    ).run({ ...task, now, userId: req.user.id });
    res.status(201).json(find(lastInsertRowid, req.user.id));
  });

  app.put('/api/tasks/:id', (req, res) => {
    if (!find(req.params.id, req.user.id)) return notFound(res);
    const { errors, task } = validateTask(req.body);
    if (Object.keys(errors).length) return invalid(res, errors);
    db.prepare(
      `UPDATE tasks SET title=@title, description=@description, status=@status,
       due_date=@due_date, updated_at=@now WHERE id=@id AND user_id=@userId`
    ).run({ ...task, now: new Date().toISOString(), id: req.params.id, userId: req.user.id });
    res.json(find(req.params.id, req.user.id));
  });

  app.delete('/api/tasks/:id', (req, res) => {
    const { changes } = db.prepare('DELETE FROM tasks WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    return changes ? res.status(204).end() : notFound(res);
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Route not found.' }));

  if (staticDir) {
    app.use(express.static(staticDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || path.extname(req.path)) return next();
      res.sendFile(path.join(staticDir, 'index.html'));
    });
  }

  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({
      error: status === 500 ? 'Something went wrong on the server.' : 'Invalid request body.'
    });
  });

  return app;
}
