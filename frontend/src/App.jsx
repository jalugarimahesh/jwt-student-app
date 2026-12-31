
import React, { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function App() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");

  const [students, setStudents] = useState([]);
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [search, setSearch] = useState("");

  const [editingStudent, setEditingStudent] = useState(null);
  const [editName, setEditName] = useState("");
  const [editCourse, setEditCourse] = useState("");

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [dialog, setDialog] = useState(null);

  const authHeaders = {
    Authorization: `Bearer ${token}`
  };

  const notify = (message, type = "success") => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchStudents = async (jwtToken = token) => {
    try {
      const response = await axios.get(`${API}/students`, {
        headers: {
          Authorization: `Bearer ${jwtToken}`
        }
      });

      const records = Array.isArray(response.data)
        ? response.data
        : response.data.students;

      setStudents(Array.isArray(records) ? records : []);

    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to load student records.",
        "error"
      );
    }
  };

  useEffect(() => {
    if (token) {
      fetchStudents(token);
    }
  }, [token]);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!API) {
      notify("API URL is not configured.", "error");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(`${API}/login`, {
        username,
        password
      });

      const receivedToken = response.data.token;

      if (!receivedToken) {
        throw new Error("The server did not return an authentication token.");
      }

      localStorage.setItem("token", receivedToken);
      setToken(receivedToken);
      setPassword("");
      notify("Welcome back. You are now signed in.");
    } catch (error) {
      notify(
        error.response?.data?.message || error.message || "Unable to sign in.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();

    const cleanName = name.trim();
    const cleanCourse = course.trim();

    if (!cleanName || !cleanCourse) {
      notify("Please complete all required fields.", "error");
      return;
    }

    setLoading(true);

    try {
      await axios.post(
        `${API}/students`,
        { name: cleanName, course: cleanCourse },
        { headers: authHeaders }
      );

      setName("");
      setCourse("");
      await fetchStudents();
      notify("Student has been added successfully.");
    } catch (error) {
      notify(
        error.response?.data?.message || "Unable to add student.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const openEditPanel = (student) => {
    setEditingStudent(student);
    setEditName(student.name);
    setEditCourse(student.course);
  };

  const closeEditPanel = () => {
    setEditingStudent(null);
    setEditName("");
    setEditCourse("");
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();

    if (!editingStudent) return;

    const cleanName = editName.trim();
    const cleanCourse = editCourse.trim();

    if (!cleanName || !cleanCourse) {
      notify("Please complete all required fields.", "error");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.put(
        `${API}/students/${editingStudent.id}`,
        {
          name: cleanName,
          course: cleanCourse
        },
        { headers: authHeaders }
      );

      // Update the table immediately
      const updatedStudent = response.data.student || {
        ...editingStudent,
        name: cleanName,
        course: cleanCourse
      };

      setStudents(prev =>
        prev.map(student =>
          String(student.id) === String(editingStudent.id)
            ? updatedStudent
            : student
        )
      );

      closeEditPanel();
      notify("Student details updated successfully!");

      // Confirm the latest records from the backend
      await fetchStudents();

    } catch (error) {
      console.error("UPDATE ERROR:", error);
      console.error("SERVER RESPONSE:", error.response?.data);
      console.error("STATUS CODE:", error.response?.status);

      notify(
        error.response?.data?.message ||
        error.message ||
        "Unable to update student.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!dialog?.student) return;

    const student = dialog.student;
    setLoading(true);

    try {
      await axios.delete(`${API}/students/${student.id}`, {
        headers: authHeaders
      });

      setDialog(null);

      if (editingStudent?.id === student.id) {
        closeEditPanel();
      }

      await fetchStudents();
      notify("Student record has been deleted.");
    } catch (error) {
      setDialog(null);
      notify(
        error.response?.data?.message || "Unable to delete student.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setStudents([]);
    setName("");
    setCourse("");
    setSearch("");
    closeEditPanel();
    setDialog(null);
    setUsername("");
    setPassword("");
    notify("You have been signed out.");
  };

  const filteredStudents = students.filter((student) =>
    `${student.name} ${student.course} ${student.id}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const courseCount = new Set(
    students.map((student) => student.course.toLowerCase())
  ).size;

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Student Portal home">
          <div className="brand-icon">S</div>
          <div>
            <h1>Student Portal</h1>
            <span>Administration System</span>
          </div>
        </a>

        {token && (
          <div className="header-actions">
            <div className="account-info">
              <div className="avatar">A</div>
              <div className="account-text">
                <strong>Administrator</strong>
                <span>System account</span>
              </div>
            </div>

            <button
              className="logout-btn"
              onClick={() => setDialog({ type: "logout" })}
            >
              Sign out
            </button>
          </div>
        )}
      </header>

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          <span className="toast-icon">
            {toast.type === "success" ? "✓" : "!"}
          </span>
          <span className="toast-message">{toast.message}</span>
          <button
            className="toast-close"
            onClick={() => setToast(null)}
            aria-label="Close notification"
          >
            ×
          </button>
        </div>
      )}

      {!token ? (
        <main className="login-wrapper">
          <form className="login-card" onSubmit={handleLogin}>
            <div className="login-icon">S</div>
            <div className="login-heading">
              <span className="eyebrow">ADMINISTRATION</span>
              <h2>Sign in to your account</h2>
              <p>Enter your credentials to access the student portal.</p>
            </div>

            <div className="field">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            <button
              type="submit"
              className="primary-btn login-submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign in"}
            </button>

            <p className="login-security">
              Protected access · JWT authentication
            </p>
          </form>
        </main>
      ) : (
        <main className="dashboard">
          <section className="page-heading">
            <div>
              <span className="eyebrow">OVERVIEW</span>
              <h2>Student Management</h2>
              <p>Manage student information and academic records.</p>
            </div>
            <span className="status-label">
              <span className="status-dot" />
              System active
            </span>
          </section>

          <section className="stats-grid">
            <article className="stat-card">
              <div className="stat-top">
                <span>Total students</span>
                <span className="stat-symbol">ST</span>
              </div>
              <strong className="stat-number">{students.length}</strong>
              <span className="stat-note">Registered student records</span>
            </article>

            <article className="stat-card">
              <div className="stat-top">
                <span>Courses represented</span>
                <span className="stat-symbol">CR</span>
              </div>
              <strong className="stat-number">{courseCount}</strong>
              <span className="stat-note">Distinct courses in records</span>
            </article>
          </section>

          <section className="content-panel">
            <div className="section-heading">
              <div>
                <span className="eyebrow">NEW RECORD</span>
                <h3>Add a student</h3>
                <p>Enter the student's basic academic information.</p>
              </div>
            </div>

            <form className="student-form" onSubmit={handleAddStudent}>
              <div className="field">
                <label htmlFor="studentName">Student name</label>
                <input
                  id="studentName"
                  type="text"
                  placeholder="Enter full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="studentCourse">Course / Department</label>
                <input
                  id="studentCourse"
                  type="text"
                  placeholder="Example: CSE"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="primary-btn add-btn"
                disabled={loading}
              >
                {loading ? "Please wait..." : "+ Add student"}
              </button>
            </form>
          </section>

          <section className="content-panel records-panel">
            <div className="records-heading">
              <div>
                <span className="eyebrow">DIRECTORY</span>
                <h3>Student records</h3>
                <p>View, search and manage registered students.</p>
              </div>

              <div className="record-count">
                {filteredStudents.length} of {students.length} records
              </div>
            </div>

            <div className="table-toolbar">
              <div className="search-box">
                <span className="search-symbol">⌕</span>
                <input
                  type="search"
                  placeholder="Search by name, course or ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search student records"
                />
              </div>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>STUDENT ID</th>
                    <th>STUDENT NAME</th>
                    <th>COURSE / DEPARTMENT</th>
                    <th className="actions-heading">ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.length > 0 ? (
                    filteredStudents.map((student) => (
                      <tr key={student.id}>
                        <td className="id-cell">
                          #{String(student.id).padStart(3, "0")}
                        </td>
                        <td>
                          <div className="student-cell">
                            <div className="student-avatar">
                              {student.name.charAt(0).toUpperCase()}
                            </div>
                            <strong>{student.name}</strong>
                          </div>
                        </td>
                        <td>
                          <span className="course-badge">
                            {student.course}
                          </span>
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              className="table-action edit-action"
                              onClick={() => openEditPanel(student)}
                              disabled={loading}
                            >
                              Edit
                            </button>
                            <button
                              className="table-action delete-action"
                              onClick={() =>
                                setDialog({ type: "delete", student })
                              }
                              disabled={loading}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" className="empty-state">
                        <div className="empty-icon">—</div>
                        <strong>
                          {students.length === 0
                            ? "No student records yet"
                            : "No matching records"}
                        </strong>
                        <p>
                          {students.length === 0
                            ? "Add a student using the form above."
                            : "Try another name, course or student ID."}
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      )}

      <footer>
        Student Administration System
        <span> · </span>
        Secure portal
      </footer>

      {editingStudent && (
        <div className="drawer-backdrop" onMouseDown={closeEditPanel}>
          <aside
            className="edit-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="editTitle"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="drawer-header">
              <div>
                <span className="eyebrow">STUDENT RECORD</span>
                <h3 id="editTitle">Edit student</h3>
                <p>Update the student's information below.</p>
              </div>
              <button
                className="icon-close"
                onClick={closeEditPanel}
                aria-label="Close edit panel"
              >
                ×
              </button>
            </div>

            <form className="drawer-form" onSubmit={handleUpdateStudent}>
              <div className="field">
                <label htmlFor="editName">Student name</label>
                <input
                  id="editName"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="editCourse">Course / Department</label>
                <input
                  id="editCourse"
                  value={editCourse}
                  onChange={(e) => setEditCourse(e.target.value)}
                  required
                />
              </div>

              <div className="drawer-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={closeEditPanel}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="primary-btn"
                  disabled={loading}
                >
                  {loading ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {dialog && (
        <div className="modal-backdrop">
          <section
            className="confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialogTitle"
          >
            <div
              className={`confirm-icon ${dialog.type === "delete" ? "danger" : "neutral"
                }`}
            >
              {dialog.type === "delete" ? "!" : "↗"}
            </div>

            <h3 id="dialogTitle">
              {dialog.type === "delete"
                ? "Delete student record?"
                : "Sign out of the portal?"}
            </h3>

            <p>
              {dialog.type === "delete"
                ? `This will permanently remove ${dialog.student.name}'s record. This action cannot be undone.`
                : "Are you sure you want to end your current session?"}
            </p>

            <div className="modal-actions">
              <button
                className="secondary-btn"
                onClick={() => setDialog(null)}
                disabled={loading}
              >
                Cancel
              </button>

              <button
                className={
                  dialog.type === "delete"
                    ? "danger-btn"
                    : "primary-btn"
                }
                onClick={
                  dialog.type === "delete"
                    ? handleDeleteStudent
                    : handleLogout
                }
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : dialog.type === "delete"
                    ? "Delete record"
                    : "Sign out"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
