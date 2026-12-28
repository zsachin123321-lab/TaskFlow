async function request(path, options = {}, withTotal = false) {
  let res;
  try {
    res = await fetch(`/api/tasks${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }
  if (res.status === 401) window.dispatchEvent(new Event('unauthorized'));
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null)
    throw new Error(data?.error || 'The server did not respond correctly. Is the backend running?');
  return withTotal ? { tasks: data, total: Number(res.headers.get('X-Total-Count')) } : data;
}

export const listTasks = (search, status, signal) =>
  request(`?${new URLSearchParams({ search, status })}`, { signal });
export const PAGE_SIZE = 5;
export const listPage = (search, status, sort, page, signal) =>
  request(`?${new URLSearchParams({ search, status, sort, page, limit: PAGE_SIZE })}`, { signal }, true);
export const saveTask = (task) =>
  request(task.id ? `/${task.id}` : '', {
    method: task.id ? 'PUT' : 'POST',
    body: JSON.stringify(task)
  });
export const deleteTask = (id) => request(`/${id}`, { method: 'DELETE' });
