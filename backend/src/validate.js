export const STATUSES = ['to_do', 'in_progress', 'completed'];

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

export function validateTask(body = {}) {
  const errors = {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = body.description ?? '';
  const status = body.status ?? 'to_do';
  const due_date = body.due_date || null;

  if ([...title].length < 3 || [...title].length > 120)
    errors.title = 'Title must be 3 to 120 characters.';
  if (typeof description !== 'string') errors.description = 'Description must be text.';
  if (!STATUSES.includes(status)) errors.status = `Status must be one of: ${STATUSES.join(', ')}.`;
  if (due_date && !isDate(due_date)) errors.due_date = 'Due date must be a real date (YYYY-MM-DD).';

  return { errors, task: { title, description, status, due_date } };
}
