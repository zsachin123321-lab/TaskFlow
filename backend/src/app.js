import express from 'express';
import { STATUSES, validateTask } from './validate.js';

export function createApp(db) {
  const app = express();
  app.use(express.json());

  app.param('id', (req, res, next, id) => {
    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))
      return res.status(400).json({ error: 'Task ID must be a positive integer.' });
    next();
  });

  const find = (id) => db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  const notFound = (res) => res.status(404).json({ error: 'Task not found.' });
  const invalid = (res, errors) =>
    res.status(400).json({ error: Object.values(errors).join(' '), fields: errors });

  app.get('/api/tasks', (req, res) => {
    const { search = '', status = '' } = req.query;
    if (typeof search !== 'string' || typeof status !== 'string') return invalid(res, { query: 'Search and status must be strings.' });
    if (status && !STATUSES.includes(status)) return invalid(res, { status: 'Unknown status.' });
    const like = `%${String(search).replace(/[\\%_]/g, '\\$&')}%`;
    const rows = db.prepare(
      `SELECT * FROM tasks WHERE title LIKE ? ESCAPE '\\'
       AND (? = '' OR status = ?) ORDER BY created_at DESC, id DESC`
    ).all(like, status, status);
    res.json(rows);
  });

  app.get('/api/tasks/:id', (req, res) => {
    const task = find(req.params.id);
    return task ? res.json(task) : notFound(res);
  });

  app.post('/api/tasks', (req, res) => {
    const { errors, task } = validateTask(req.body);
    if (Object.keys(errors).length) return invalid(res, errors);
    const now = new Date().toISOString();
    const { lastInsertRowid } = db.prepare(
      `INSERT INTO tasks (title, description, status, due_date, created_at, updated_at)
       VALUES (@title, @description, @status, @due_date, @now, @now)`
    ).run({ ...task, now });
    res.status(201).json(find(lastInsertRowid));
  });

  app.put('/api/tasks/:id', (req, res) => {
    if (!find(req.params.id)) return notFound(res);
    const { errors, task } = validateTask(req.body);
    if (Object.keys(errors).length) return invalid(res, errors);
    db.prepare(
      `UPDATE tasks SET title=@title, description=@description, status=@status,
       due_date=@due_date, updated_at=@now WHERE id=@id`
    ).run({ ...task, now: new Date().toISOString(), id: req.params.id });
    res.json(find(req.params.id));
  });

  app.delete('/api/tasks/:id', (req, res) => {
    const { changes } = db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
    return changes ? res.status(204).end() : notFound(res);
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Route not found.' }));

  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({
      error: status === 500 ? 'Something went wrong on the server.' : 'Invalid request body.'
    });
  });

  return app;
}
