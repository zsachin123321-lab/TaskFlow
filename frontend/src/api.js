async function request(path, options = {}) {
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
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null)
    throw new Error(data?.error || 'The server did not respond correctly. Is the backend running?');
  return data;
}

export const listTasks = (search, status, signal) =>
  request(`?${new URLSearchParams({ search, status })}`, { signal });
export const saveTask = (task) =>
  request(task.id ? `/${task.id}` : '', {
    method: task.id ? 'PUT' : 'POST',
    body: JSON.stringify(task)
  });
export const deleteTask = (id) => request(`/${id}`, { method: 'DELETE' });
