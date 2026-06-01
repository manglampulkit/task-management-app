import { useState, useEffect } from "react";
import "./App.css";

export default function App() {
  // Auth state
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState("login"); // "login" or "register"
  const [currentUser, setCurrentUser] = useState(null);
  
  // Task state
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("pending");
  
  // UI state
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

  // Utility to show messages
  const showError = (msg) => {
    setError(msg);
    setTimeout(() => setError(""), 4000);
  };

  const showSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 3000);
  };

  /* ================= AUTH: GET CURRENT USER ================= */
  const fetchCurrentUser = async (tok) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/me/`, {
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data);
      }
    } catch (err) {
      console.error("Failed to fetch user:", err);
    }
  };

  /* ================= LOGIN ================= */
  const login = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      showError("Please enter username and password");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Login failed");
      }

      const data = await res.json();
      const tok = data.access || data.token;
      setToken(tok);
      localStorage.setItem("token", tok);
      setUsername("");
      setPassword("");
      setAuthMode("login");
      showSuccess("Logged in!");
      await fetchCurrentUser(tok);
    } catch (err) {
      showError(err.message || "Login error");
    } finally {
      setLoading(false);
    }
  };

  /* ================= REGISTER ================= */
  const register = async (e) => {
    e.preventDefault();
    if (!username || !email || !password) {
      showError("Please fill all fields");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(
          errData.username?.[0] || errData.email?.[0] || "Registration failed"
        );
      }

      showSuccess("User created! Please login.");
      setAuthMode("login");
      setUsername("");
      setEmail("");
      setPassword("");
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ================= LOAD TASKS ================= */
  const loadTasks = async (tok = token) => {
    if (!tok) return;
    try {
      const res = await fetch(`${API_BASE}/api/v1/tasks/`, {
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(Array.isArray(data) ? data : []);
      } else {
        showError("Failed to load tasks");
      }
    } catch (err) {
      showError("Network error loading tasks");
    }
  };

  useEffect(() => {
    if (token) {
      loadTasks(token);
      fetchCurrentUser(token);
    }
  }, [token]);

  /* ================= ADD/UPDATE TASK ================= */
  const saveTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showError("Task title is required");
      return;
    }

    setLoading(true);
    try {
      const method = editingId ? "PUT" : "POST";
      const url = editingId
        ? `${API_BASE}/api/v1/tasks/${editingId}/`
        : `${API_BASE}/api/v1/tasks/`;

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          status,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to save task");
      }

      setTitle("");
      setDescription("");
      setStatus("pending");
      setEditingId(null);
      showSuccess(editingId ? "Task updated!" : "Task added!");
      loadTasks();
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ================= EDIT TASK ================= */
  const editTask = (task) => {
    setEditingId(task.id);
    setTitle(task.title);
    setDescription(task.description || "");
    setStatus(task.status || "pending");
  };

  /* ================= DELETE TASK ================= */
  const deleteTask = async (id) => {
    if (!confirm("Delete this task?")) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/tasks/${id}/`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) throw new Error("Failed to delete");
      showSuccess("Task deleted!");
      loadTasks();
    } catch (err) {
      showError(err.message);
    } finally {
      setLoading(false);
    }
  };

  /* ================= LOGOUT ================= */
  const logout = () => {
    setToken("");
    setCurrentUser(null);
    localStorage.removeItem("token");
    setTasks([]);
    showSuccess("Logged out!");
  };

  /* ================= AUTH UI ================= */
  if (!token) {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <h1>📝 Task Manager</h1>
          <div className="auth-toggle">
            <button
              className={authMode === "login" ? "active" : ""}
              onClick={() => setAuthMode("login")}
            >
              Login
            </button>
            <button
              className={authMode === "register" ? "active" : ""}
              onClick={() => setAuthMode("register")}
            >
              Register
            </button>
          </div>

          {error && <div className="alert error">{error}</div>}
          {success && <div className="alert success">{success}</div>}

          <form onSubmit={authMode === "login" ? login : register}>
            {authMode === "login" ? (
              // Login form
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
              />
            ) : (
              // Register form - both username and email
              <>
                <input
                  type="text"
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                />
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </>
            )}
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
            <button type="submit" disabled={loading}>
              {loading
                ? "Loading..."
                : authMode === "login"
                  ? "Login"
                  : "Register"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* ================= MAIN APP UI ================= */
  return (
    <div className="app-container">
      <header className="app-header">
        <h1>📝 Task Manager</h1>
        <div className="user-info">
          {currentUser && (
            <span>Welcome, <strong>{currentUser.username}</strong></span>
          )}
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      <main className="app-main">
        {/* Task Form */}
        <section className="task-form-section">
          <h2>{editingId ? "Edit Task" : "Add New Task"}</h2>
          <form onSubmit={saveTask} className="task-form">
            <input
              type="text"
              placeholder="Task title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={loading}
              required
            />
            <textarea
              placeholder="Task description (optional)"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={loading}
              rows="3"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={loading}
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
            <div className="form-buttons">
              <button type="submit" disabled={loading}>
                {loading ? "Saving..." : editingId ? "Update Task" : "Add Task"}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setEditingId(null);
                    setTitle("");
                    setDescription("");
                    setStatus("pending");
                  }}
                  disabled={loading}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Tasks List */}
        <section className="tasks-section">
          <h2>Your Tasks ({tasks.length})</h2>
          {tasks.length === 0 ? (
            <p className="no-tasks">No tasks yet. Add one above!</p>
          ) : (
            <div className="tasks-grid">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className={`task-card status-${task.status}`}
                >
                  <div className="task-header">
                    <h3>{task.title}</h3>
                    <span className={`status-badge status-${task.status}`}>
                      {task.status}
                    </span>
                  </div>
                  {task.description && (
                    <p className="task-description">{task.description}</p>
                  )}
                  <div className="task-meta">
                    <small>
                      Created:{" "}
                      {new Date(task.created_at).toLocaleDateString()}
                    </small>
                  </div>
                  <div className="task-actions">
                    <button
                      className="edit-btn"
                      onClick={() => editTask(task)}
                      disabled={loading}
                    >
                      ✏️ Edit
                    </button>
                    <button
                      className="delete-btn"
                      onClick={() => deleteTask(task.id)}
                      disabled={loading}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}