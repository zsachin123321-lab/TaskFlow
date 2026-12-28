import { useEffect, useState } from 'react';
import { PAGE_SIZE, deleteTask, listPage, listTasks, saveTask } from './api.js';
import { STATUSES } from './status.js';
import TaskForm from './TaskForm.jsx';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [counts, setCounts] = useState(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((v) => v + 1);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    listTasks('', '', controller.signal).then(all => setCounts({ total: all.length, ...Object.fromEntries(Object.keys(STATUSES).map(s => [s, all.filter(t => t.status === s).length])) })).catch(() => {});
    listPage(search, status, sort, page, controller.signal)
      .then((data) => {
        const last = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
        if (page > last) return setPage(last);
        setTasks(data.tasks); setTotal(data.total); setError(''); setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setLoading(false);
      });
    return () => controller.abort();
  }, [search, status, sort, page, version]);

  async function run(id, action, success) {
    setBusy(id);
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(success);
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  }

  function remove(task) {
    if (window.confirm(`Delete “${task.title}”? This cannot be undone.`))
      run(task.id, () => deleteTask(task.id), 'Task deleted.');
  }

  if (editing) {
    return (
      <main>
        <TaskForm
          task={editing}
          onCancel={() => setEditing(null)}
          onSaved={(text) => { setEditing(null); setMessage(text); reload(); }}
        />
      </main>
    );
  }

  return (
    <main>
      <header>
        <div><span className="eyebrow">YOUR PERSONAL WORKSPACE</span><h1>TaskFlow<span>.</span></h1><p>Make today count.</p></div>
        <button className="primary" onClick={() => { setMessage(''); setEditing({}); }}>+ Add task</button>
      </header>
      <section className="stats" aria-label="Task summary">
        {Object.entries({total:'All tasks',to_do:'To do',in_progress:'In progress',completed:'Completed'}).map(([key,label]) => <article key={key}><small>{label}</small><strong>{counts ? counts[key] : '—'}</strong></article>)}
      </section>
      <div className="filters">
        <input type="search" aria-label="Search by title" placeholder="Search by title"
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {Object.entries(STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select aria-label="Sort tasks" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="due">Due date</option>
          <option value="title">Title A–Z</option>
        </select>
      </div>

      {message && <p className="success" role="status">{message}</p>}
      {error && <p className="error" role="alert">{error} <button onClick={reload}>Retry</button></p>}
      {loading && <p>Loading tasks…</p>}
      {!loading && !error && tasks.length === 0 && (
        <p>{search || status ? 'No tasks match your search.' : 'No tasks yet. Select “Add task” to create one.'}</p>
      )}

      <div className="list-heading"><h2>My tasks</h2><small>{total} found</small></div>
      <ul>
        {tasks.map((task) => (
          <li key={task.id} className={task.status}>
            <div>
              <strong>{task.title}</strong>
              {task.description && <p>{task.description}</p>}
              <small>{task.due_date ? `Due ${task.due_date}` : 'No due date'}</small>
            </div>
            <select aria-label={`Status of ${task.title}`} value={task.status} disabled={busy === task.id}
              onChange={(e) => run(task.id, () => saveTask({ ...task, status: e.target.value }), 'Status updated.')}>
              {Object.entries(STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <button onClick={() => { setMessage(''); setEditing(task); }}>Edit</button>
            <button onClick={() => remove(task)} disabled={busy === task.id}>Delete</button>
          </li>
        ))}
      </ul>
      {total > PAGE_SIZE && (
        <nav className="pagination" aria-label="Task pages">
          <button onClick={() => setPage(page - 1)} disabled={loading || page === 1}>Previous</button>
          <span>Page {page} of {Math.ceil(total / PAGE_SIZE)}</span>
          <button onClick={() => setPage(page + 1)} disabled={loading || page >= Math.ceil(total / PAGE_SIZE)}>Next</button>
        </nav>
      )}
    </main>
  );
}
