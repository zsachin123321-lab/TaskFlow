import { useEffect, useState } from 'react';
import App from './App.jsx';

async function call(path, body) {
  const res = await fetch(`/api/auth/${path}`, body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw Object.assign(new Error(data?.error || 'Cannot reach the server.'), { status: res.status });
  return data;
}

export default function Auth() {
  const [user, setUser] = useState(undefined);
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener('unauthorized', expired);
    call('me').then(setUser).catch((err) => {
      setUser(null);
      if (err.status !== 401) setError(err.message);
    });
    return () => window.removeEventListener('unauthorized', expired);
  }, []);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      setUser(await call(mode, form));
      setForm({ username: '', password: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await call('logout', {});
      setUser(null);
    } catch (err) {
      window.alert(err.message);
    }
  }

  if (user === undefined) return <main><p>Loading…</p></main>;
  if (user) {
    return (
      <>
        <div className="userbar">{user.username} <button onClick={logout}>Log out</button></div>
        <App key={user.username} />
      </>
    );
  }
  return (
    <main>
      <form className="form" onSubmit={submit}>
        <h1>TaskFlow</h1>
        <h2>{mode === 'login' ? 'Log in' : 'Create account'}</h2>
        {error && <p className="error" role="alert">{error}</p>}
        <label>Username<input name="username" value={form.username} onChange={set} autoComplete="username" required /></label>
        <label>Password (8 characters or more)
          <input type="password" name="password" value={form.password} onChange={set} required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        </label>
        <button className="primary" disabled={busy}>{mode === 'login' ? 'Log in' : 'Sign up'}</button>
        <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'I need an account' : 'I already have an account'}
        </button>
      </form>
    </main>
  );
}
