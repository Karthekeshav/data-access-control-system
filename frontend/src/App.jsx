import { useState } from 'react';
import './App.css';

const API = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = {};

  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const data = await response.json().catch(() => null);

  if (!data) {
    throw new Error('Unexpected response. Check that the backend is running.');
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
  const [users, setUsers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selected, setSelected] = useState(null);

  const [newDataset, setNewDataset] = useState({
    title: '',
    description: ''
  });

  const [choice, setChoice] = useState({
    userId: '',
    datasetId: ''
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const isAdmin = session?.user.role === 'ADMIN';

  const alreadyAssigned = assignments.some(
    assignment =>
      assignment.userId?._id === choice.userId &&
      assignment.datasetId?._id === choice.datasetId
  );

  function clearSession() {
    setSession(null);
    setDatasets([]);
    setUsers([]);
    setAssignments([]);
    setSelected(null);
    setNewDataset({ title: '', description: '' });
    setChoice({ userId: '', datasetId: '' });
    setForm({ name: '', email: '', password: '' });
    setMode('login');
  }

  function logout() {
    clearSession();
    setError('');
    setMessage('');
  }

  async function run(action) {
    setBusy(true);
    setError('');
    setMessage('');

    try {
      await action();
    } catch (err) {
      if (err.status === 401) {
        clearSession();
      }

      setError(err.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function loadDashboard(account) {
    const admin = account.user.role === 'ADMIN';

    const [datasetData, userData, accessData] = await Promise.all([
      api('/datasets', { token: account.token }),
      admin
        ? api('/users', { token: account.token })
        : Promise.resolve({ users: [] }),
      admin
        ? api('/access', { token: account.token })
        : Promise.resolve({ assignments: [] })
    ]);

    setDatasets(datasetData.datasets);
    setUsers(userData.users);
    setAssignments(accessData.assignments);
    setSelected(null);
  }

  async function loadAccess() {
    const [userData, accessData] = await Promise.all([
      api('/users', { token: session.token }),
      api('/access', { token: session.token })
    ]);

    setUsers(userData.users);
    setAssignments(accessData.assignments);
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

      await loadDashboard(result);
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
      await loadDashboard(session);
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

  function grantAccess(event) {
    event.preventDefault();

    run(async () => {
      const result = await api('/access', {
        method: 'POST',
        token: session.token,
        body: choice
      });

      await loadAccess();
      setChoice({ userId: '', datasetId: '' });
      setMessage(result.message);
    });
  }

  function revokeAccess(assignment) {
    run(async () => {
      const datasetId = assignment.datasetId._id;
      const userId = assignment.userId._id;

      const result = await api(`/access/${datasetId}/${userId}`, {
        method: 'DELETE',
        token: session.token
      });

      await loadAccess();
      setMessage(result.message);
    });
  }

  return (
    <main className={session ? 'shell' : 'shell auth-shell'}>
      <header className="page-header">
        <div>
          <p className="eyebrow">DATA ACCESS CONTROL</p>
          <h1>
            {!session
              ? 'Your dataset workspace'
              : isAdmin
                ? 'Admin dashboard'
                : 'My datasets'}
          </h1>
        </div>

        {session && (
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={logout}
          >
            Sign out
          </button>
        )}
      </header>

      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}

      {message && (
        <p className="notice success" role="status">
          {message}
        </p>
      )}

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
                  disabled={busy}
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
                disabled={busy}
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
                disabled={busy}
                value={form.password}
                onChange={event =>
                  setForm({ ...form, password: event.target.value })
                }
              />
            </label>

            <button type="submit" disabled={busy}>
              {busy
                ? 'Please wait…'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Register'}
            </button>
          </form>

          <button
            type="button"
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

          {isAdmin && (
            <section className="panel">
              <h2>Create dataset</h2>

              <form onSubmit={createDataset}>
                <label>
                  Title
                  <input
                    required
                    maxLength={120}
                    disabled={busy}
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
                    disabled={busy}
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
              <h2>{isAdmin ? 'All datasets' : 'Assigned datasets'}</h2>

              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => run(() => loadDashboard(session))}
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
                    <p>
                      {dataset.description || 'No description provided.'}
                    </p>
                    <button
                      type="button"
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
                  type="button"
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

          {isAdmin && (
            <section className="panel">
              <div className="section-header">
                <h2>Manage access</h2>
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => run(loadAccess)}
                >
                  Refresh access
                </button>
              </div>

              <form className="access-form" onSubmit={grantAccess}>
                <label>
                  User
                  <select
                    required
                    disabled={busy}
                    value={choice.userId}
                    onChange={event =>
                      setChoice({
                        ...choice,
                        userId: event.target.value
                      })
                    }
                  >
                    <option value="">Choose a user</option>
                    {users.map(user => (
                      <option key={user._id} value={user._id}>
                        {user.name} ({user.email})
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Dataset
                  <select
                    required
                    disabled={busy}
                    value={choice.datasetId}
                    onChange={event =>
                      setChoice({
                        ...choice,
                        datasetId: event.target.value
                      })
                    }
                  >
                    <option value="">Choose a dataset</option>
                    {datasets.map(dataset => (
                      <option key={dataset._id} value={dataset._id}>
                        {dataset.title}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="submit"
                  disabled={
                    busy ||
                    !choice.userId ||
                    !choice.datasetId ||
                    alreadyAssigned
                  }
                >
                  Grant access
                </button>
              </form>

              {alreadyAssigned && (
                <p className="muted">
                  This user already has access to this dataset.
                </p>
              )}

              <h3 className="assignments-heading">Current assignments</h3>

              {assignments.length === 0 ? (
                <p>No access assignments yet.</p>
              ) : (
                <div className="access-table-wrapper">
                  <table className="access-table">
                    <thead>
                      <tr>
                        <th scope="col">User</th>
                        <th scope="col">Dataset</th>
                        <th scope="col">Granted by</th>
                        <th scope="col">Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {assignments.map(assignment => (
                        <tr key={assignment._id}>
                          <td>
                            <strong>
                              {assignment.userId?.name || 'Unavailable user'}
                            </strong>
                            <div className="muted">
                              {assignment.userId?.email}
                            </div>
                          </td>

                          <td>
                            {assignment.datasetId?.title ||
                              'Unavailable dataset'}
                          </td>

                          <td>
                            {assignment.grantedBy?.name ||
                              'Unavailable account'}
                          </td>

                          <td>
                            <button
                              type="button"
                              className="danger"
                              disabled={
                                busy ||
                                !assignment.userId?._id ||
                                !assignment.datasetId?._id
                              }
                              onClick={() => revokeAccess(assignment)}
                            >
                              Revoke
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}