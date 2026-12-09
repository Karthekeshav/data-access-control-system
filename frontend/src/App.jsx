import { useState } from 'react';
import './App.css';

const API = import.meta.env.VITE_API_BASE_URL || '/api';

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = {};

  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await response.json().catch(() => null);

  if (!data) {
    throw new Error('Unexpected API response. Check that the backend is running.');
  }

  if (!response.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = response.status;
    throw error;
  }

  return data;
}

export default function App() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: ''
  });

  const [session, setSession] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [selected, setSelected] = useState(null);

  const [newDataset, setNewDataset] = useState({
    title: '',
    description: ''
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function run(action) {
    setBusy(true);
    setError('');
    setMessage('');

    try {
      await action();
    } catch (err) {
      setError(err.message);

      if (err.status === 401) {
        setSession(null);
        setDatasets([]);
        setSelected(null);
      }
    } finally {
      setBusy(false);
    }
  }

  async function loadDatasets(token) {
    const data = await api('/datasets', { token });
    setDatasets(data.datasets);
    setSelected(null);
  }

  function submitAccount(event) {
    event.preventDefault();

    run(async () => {
      if (mode === 'register') {
        await api('/auth/register', {
          method: 'POST',
          body: form
        });

        setMode('login');
        setForm({ name: '', email: form.email, password: '' });
        setMessage('Account created. Sign in to continue.');
        return;
      }

      const result = await api('/auth/login', {
        method: 'POST',
        body: {
          email: form.email,
          password: form.password
        }
      });

      await loadDatasets(result.token);
      setSession(result);
      setForm({ name: '', email: '', password: '' });
    });
  }

  function createDataset(event) {
    event.preventDefault();

    run(async () => {
      await api('/datasets', {
        method: 'POST',
        token: session.token,
        body: newDataset
      });

      setNewDataset({ title: '', description: '' });
      await loadDatasets(session.token);
      setMessage('Dataset created.');
    });
  }

  function openDataset(id) {
    setSelected(null);

    run(async () => {
      const data = await api(`/datasets/${id}`, {
        token: session.token
      });

      setSelected(data.dataset);
    });
  }

  function logout() {
    setSession(null);
    setDatasets([]);
    setSelected(null);
    setNewDataset({ title: '', description: '' });
    setError('');
    setMessage('');
    setMode('login');
  }

  return (
    <main className={session ? 'shell' : 'shell auth-shell'}>
      <header className="page-header">
        <div>
          <p className="eyebrow">DATA ACCESS CONTROL</p>
          <h1>
            {session
              ? session.user.role === 'ADMIN'
                ? 'Admin dashboard'
                : 'My datasets'
              : 'Your dataset workspace'}
          </h1>
        </div>

        {session && (
          <button className="secondary" onClick={logout} disabled={busy}>
            Sign out
          </button>
        )}
      </header>

      {error && <p className="notice error" role="alert">{error}</p>}
      {message && <p className="notice success" role="status">{message}</p>}

      {!session ? (
        <section className="panel">
          <h2>{mode === 'login' ? 'Sign in' : 'Create account'}</h2>

          <form onSubmit={submitAccount}>
            {mode === 'register' && (
              <label>
                Name
                <input
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={form.name}
                  onChange={event =>
                    setForm({ ...form, name: event.target.value })
                  }
                />
              </label>
            )}

            <label>
              Email
              <input
                required
                type="email"
                maxLength={254}
                autoComplete="username"
                value={form.email}
                onChange={event =>
                  setForm({ ...form, email: event.target.value })
                }
              />
            </label>

            <label>
              Password
              <input
                required
                type="password"
                minLength={mode === 'register' ? 8 : undefined}
                autoComplete={
                  mode === 'register' ? 'new-password' : 'current-password'
                }
                value={form.password}
                onChange={event =>
                  setForm({ ...form, password: event.target.value })
                }
              />
            </label>

            <button type="submit" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Register'}
            </button>
          </form>

          <button
            className="link-button"
            disabled={busy}
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setForm({ ...form, password: '' });
              setError('');
              setMessage('');
            }}
          >
            {mode === 'login'
              ? 'Need an account? Register'
              : 'Already registered? Sign in'}
          </button>
        </section>
      ) : (
        <>
          <p className="account">
            {session.user.name} · {session.user.email}
            <span className="badge">{session.user.role}</span>
          </p>

          {session.user.role === 'ADMIN' && (
            <section className="panel">
              <h2>Create dataset</h2>

              <form onSubmit={createDataset}>
                <label>
                  Title
                  <input
                    required
                    maxLength={120}
                    value={newDataset.title}
                    onChange={event =>
                      setNewDataset({
                        ...newDataset,
                        title: event.target.value
                      })
                    }
                  />
                </label>

                <label>
                  Description
                  <textarea
                    rows={3}
                    maxLength={5000}
                    value={newDataset.description}
                    onChange={event =>
                      setNewDataset({
                        ...newDataset,
                        description: event.target.value
                      })
                    }
                  />
                </label>

                <button type="submit" disabled={busy}>
                  Create dataset
                </button>
              </form>
            </section>
          )}

          <section className="panel">
            <div className="section-header">
              <h2>
                {session.user.role === 'ADMIN'
                  ? 'All datasets'
                  : 'Assigned datasets'}
              </h2>

              <button
                className="secondary"
                disabled={busy}
                onClick={() =>
                  run(() => loadDatasets(session.token))
                }
              >
                Refresh
              </button>
            </div>

            {datasets.length === 0 ? (
              <p>No datasets are available to your account.</p>
            ) : (
              <div className="dataset-grid">
                {datasets.map(dataset => (
                  <article className="dataset-card" key={dataset._id}>
                    <h3>{dataset.title}</h3>
                    <p>{dataset.description || 'No description provided.'}</p>
                    <button
                      disabled={busy}
                      onClick={() => openDataset(dataset._id)}
                    >
                      View details
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>

          {selected && (
            <section className="panel">
              <div className="section-header">
                <h2>{selected.title}</h2>
                <button
                  className="secondary"
                  onClick={() => setSelected(null)}
                >
                  Close
                </button>
              </div>

              <p className="description">
                {selected.description || 'No description provided.'}
              </p>

              <p className="muted">
                Created {new Date(selected.createdAt).toLocaleString()}
              </p>
            </section>
          )}
        </>
      )}
    </main>
  );
}