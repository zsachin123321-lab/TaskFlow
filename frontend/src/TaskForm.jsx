import { useRef, useState } from 'react';
import { saveTask } from './api.js';
import { STATUSES } from './status.js';

export default function TaskForm({ task, onSaved, onCancel }) {
  const [form, setForm] = useState(
    { title: '', description: '', status: 'to_do', ...task, due_date: task.due_date || '' }
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (submitting.current) return;
    const length = [...form.title.trim()].length;
    if (length < 3 || length > 120) return setError('Title must be 3 to 120 characters.');
    submitting.current = true;
    setSaving(true);
    setError('');
    try {
      await saveTask(form);
      onSaved(task.id ? 'Task saved.' : 'Task added.');
    } catch (err) {
      setError(err.message);
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <h2>{task.id ? 'Edit task' : 'Add task'}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <label>Title<input name="title" required minLength={3} maxLength={120} value={form.title} onChange={set} autoFocus /></label>
      <label>Description (optional)
        <textarea name="description" rows="3" value={form.description} onChange={set} />
      </label>
      <label>Status
        <select name="status" value={form.status} onChange={set}>
          {Object.entries(STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <label>Due date (optional)
        <input type="date" name="due_date" value={form.due_date} onChange={set} />
      </label>
      <div className="actions">
        <button className="primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        <button type="button" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>
    </form>
  );
}
