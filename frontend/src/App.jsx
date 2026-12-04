import { useEffect, useState } from 'react';
import { getAllTasks, createTask } from './api/taskService';
import { loginUser, registerUser } from './api/authService';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('jwt_token') || '');
  const [currentUser, setCurrentUser] = useState(localStorage.getItem('username') || '');
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      loadTasks();
    }
  }, [token]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const data = await getAllTasks();
      setTasks(data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        handleLogout();
      } else {
        setError('Failed to connect to Spring Boot server.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const data = isRegisterMode
        ? await registerUser({ username, password })
        : await loginUser({ username, password });

      localStorage.setItem('jwt_token', data.token);
      localStorage.setItem('username', data.username);
      setToken(data.token);
      setCurrentUser(data.username);
      setUsername('');
      setPassword('');
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.message ||
          'Authentication failed. Check your credentials.'
      );
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('username');
    setToken('');
    setCurrentUser('');
    setTasks([]);
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const newTask = await createTask({ title, description });
      setTasks((prev) => [...prev, newTask]);
      setTitle('');
      setDescription('');
    } catch (err) {
      const serverErrors = err.response?.data?.errors;
      if (serverErrors?.title) {
        setError(serverErrors.title);
      } else {
        setError(err.response?.data?.detail || 'Something went wrong');
      }
    }
  };

  if (!token) {
    return (
      <div style={{ maxWidth: '400px', margin: '4rem auto', fontFamily: 'sans-serif' }}>
        <h2>{isRegisterMode ? 'Create Account' : 'Sign In to Task Manager'}</h2>
        <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={{ padding: '8px' }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ padding: '8px' }}
          />
          <button type="submit" style={{ padding: '10px', cursor: 'pointer' }}>
            {isRegisterMode ? 'Register' : 'Login'}
          </button>
        </form>

        {error && <p style={{ color: 'red', marginTop: '10px' }}>{error}</p>}

        <p style={{ marginTop: '15px' }}>
          {isRegisterMode ? 'Already have an account? ' : "Don't have an account? "}
          <button
            type="button"
            onClick={() => {
              setIsRegisterMode(!isRegisterMode);
              setError('');
            }}
            style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', textDecoration: 'underline' }}
          >
            {isRegisterMode ? 'Login' : 'Register'}
          </button>
        </p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '600px', margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1>Task Manager</h1>
        <div>
          <span style={{ marginRight: '12px' }}>Hi, <strong>{currentUser}</strong></span>
          <button onClick={handleLogout} style={{ padding: '6px 12px', cursor: 'pointer' }}>
            Logout
          </button>
        </div>
      </div>

      <form onSubmit={handleCreateTask} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '15px' }}>
        <input
          type="text"
          placeholder="Task title (required)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ padding: '8px' }}
        />
        <input
          type="text"
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={{ padding: '8px' }}
        />
        <button type="submit" style={{ padding: '10px', cursor: 'pointer' }}>Add Task</button>
      </form>

      {error && <p style={{ color: 'red', marginTop: '10px' }}>{error}</p>}

      <hr style={{ margin: '20px 0' }} />

      {loading ? (
        <p>Loading tasks...</p>
      ) : (
        <ul>
          {tasks.map((task) => (
            <li key={task.id} style={{ marginBottom: '8px' }}>
              <strong>{task.title}</strong> — {task.description || 'No description'}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}