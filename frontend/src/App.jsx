import { useState, useEffect } from 'react';
import axiosClient from './api/axiosClient';
import './App.css';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [username, setUsername] = useState(localStorage.getItem('username') || '');
  const [isRegister, setIsRegister] = useState(false);

  const [authForm, setAuthForm] = useState({ username: '', password: '' });
  const [authError, setAuthError] = useState('');

  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [taskError, setTaskError] = useState('');

  useEffect(() => {
    const handleForceLogout = () => {
      setToken('');
      setUsername('');
      setTasks([]);
    };
    window.addEventListener('auth-logout', handleForceLogout);
    return () => window.removeEventListener('auth-logout', handleForceLogout);
  }, []);

  useEffect(() => {
    if (token) {
      fetchTasks();
    }
  }, [token]);

  const fetchTasks = async () => {
    try {
      const response = await axiosClient.get('/tasks');
      setTasks(response.data);
      setTaskError('');
    } catch (err) {
      setTaskError(err.response?.data?.detail || 'Failed to load tasks');
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    const endpoint = isRegister ? '/auth/register' : '/auth/login';

    try {
      const response = await axiosClient.post(endpoint, authForm);
      const { token: newToken, refreshToken, username: returnedUser } = response.data;

      localStorage.setItem('token', newToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('username', returnedUser);

      setToken(newToken);
      setUsername(returnedUser);
      setAuthForm({ username: '', password: '' });
    } catch (err) {
      setAuthError(err.response?.data?.detail || 'Authentication failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('username');
    setToken('');
    setUsername('');
    setTasks([]);
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const response = await axiosClient.post('/tasks', { title, description });
      setTasks([...tasks, response.data]);
      setTitle('');
      setDescription('');
      setTaskError('');
    } catch (err) {
      setTaskError(err.response?.data?.detail || 'Could not create task');
    }
  };

if (!token) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <h1>Task Manager</h1>
          <h2>{isRegister ? 'Create your account' : 'Sign in to continue'}</h2>
          {authError && <p className="error">{authError}</p>}

          <form onSubmit={handleAuthSubmit} className="auth-form">
            <input
              type="text"
              placeholder="Username"
              value={authForm.username}
              onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              required
            />
            <button type="submit">{isRegister ? 'Create Account' : 'Sign In'}</button>
          </form>

          <p className="toggle-text">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              className="toggle-link"
              onClick={() => {
                setIsRegister(!isRegister);
                setAuthError('');
              }}
            >
              {isRegister ? 'Sign In' : 'Register'}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Task Manager</h1>
        <div>
          <span style={{ marginRight: '1rem' }}>Hi, <strong>{username}</strong></span>
          <button onClick={handleLogout} style={{ padding: '0.4rem 0.8rem' }}>Logout</button>
        </div>
      </div>

      {taskError && <p className="error">{taskError}</p>}

      <form onSubmit={handleAddTask} className="task-form">
        <input
          type="text"
          placeholder="Task title (required)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <button type="submit">Add Task</button>
      </form>

      <hr />

      <ul className="task-list">
        {tasks.map((task) => (
          <li key={task.id}>
            <strong>{task.title}</strong> {task.description && `— ${task.description}`}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;