import { useEffect, useState } from 'react'
import './App.css'

const API_BASE = 'http://localhost:5000/api/students'

const EMPTY_FORM = {
  username: '',
  password: '',
  year: '',
  department: '',
}

function App() {
  const [students, setStudents] = useState([])
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [search, setSearch] = useState('')
  const [loadingList, setLoadingList] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState({ message: '', isError: false })

  async function fetchStudents() {
    setLoadingList(true)
    try {
      const res = await fetch(API_BASE)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load students')
      setStudents(data.students || [])
    } catch (err) {
      setStatus({
        message: err.message || 'Could not load students from Flask',
        isError: true,
      })
    } finally {
      setLoadingList(false)
    }
  }

  useEffect(() => {
    fetchStudents()
  }, [])

  function handleChange(e) {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  function startEdit(student) {
    setEditingId(student.id)
    setFormData({
      username: student.username,
      password: '', // leave blank to keep existing password
      year: String(student.year),
      department: student.department,
    })
    setStatus({ message: `Editing student #${student.id} (${student.username})`, isError: false })
  }

  function cancelEdit() {
    setEditingId(null)
    setFormData(EMPTY_FORM)
    setStatus({ message: '', isError: false })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setStatus({ message: '', isError: false })

    const isEditing = editingId !== null
    const url = isEditing ? `${API_BASE}/${editingId}` : API_BASE
    const method = isEditing ? 'PUT' : 'POST'

    // When editing, omit empty password so backend keeps existing hash
    const payload = { ...formData }
    if (isEditing && !payload.password.trim()) {
      delete payload.password
    }

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Operation failed')

      setStatus({
        message: isEditing ? 'Student record updated.' : 'Student registered.',
        isError: false,
      })
      setEditingId(null)
      setFormData(EMPTY_FORM)
      await fetchStudents()
    } catch (err) {
      setStatus({
        message: err.message || 'Request failed',
        isError: true,
      })
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(student) {
    const confirmed = window.confirm(
      `Delete registered student "${student.username}" (ID #${student.id})?`
    )
    if (!confirmed) return

    setStatus({ message: '', isError: false })
    try {
      const res = await fetch(`${API_BASE}/${student.id}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Delete failed')

      if (editingId === student.id) {
        setEditingId(null)
        setFormData(EMPTY_FORM)
      }
      setStatus({ message: 'Student deleted.', isError: false })
      await fetchStudents()
    } catch (err) {
      setStatus({
        message: err.message || 'Could not delete student',
        isError: true,
      })
    }
  }

  const filteredStudents = students.filter((s) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      s.username.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q) ||
      String(s.year).includes(q)
    )
  })

  return (
    <div className="portal-shell">
      <header className="portal-header">
        <div>
          <h1>Student Registration Portal</h1>
          <p className="subtitle">Create, view, update, and remove registered students</p>
        </div>
        <div className="stat-badge">
          Total Registered: <strong>{students.length}</strong>
        </div>
      </header>

      {status.message && (
        <div className={status.isError ? 'banner error' : 'banner success'}>
          {status.message}
        </div>
      )}

      <div className="portal-grid">
        {/* CREATE / UPDATE FORM */}
        <section className="card">
          <h2>{editingId !== null ? `Edit Student #${editingId}` : 'Register Student'}</h2>

          <form onSubmit={handleSubmit} className="crud-form">
            <div className="field">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                name="username"
                type="text"
                value={formData.username}
                onChange={handleChange}
                placeholder="e.g. abebe_b"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="password">
                Password {editingId !== null && <span className="hint">(blank keeps current)</span>}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                placeholder={editingId !== null ? 'Leave blank to keep current' : 'Enter password'}
                required={editingId === null}
              />
            </div>

            <div className="field">
              <label htmlFor="year">Year</label>
              <select
                id="year"
                name="year"
                value={formData.year}
                onChange={handleChange}
                required
              >
                <option value="">Select year</option>
                <option value="1">Year 1</option>
                <option value="2">Year 2</option>
                <option value="3">Year 3</option>
                <option value="4">Year 4</option>
                <option value="5">Year 5</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="department">Department</label>
              <input
                id="department"
                name="department"
                type="text"
                value={formData.department}
                onChange={handleChange}
                placeholder="e.g. Computer Science"
                required
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting
                  ? 'Saving...'
                  : editingId !== null
                    ? 'Update Student'
                    : 'Register Student'}
              </button>

              {editingId !== null && (
                <button type="button" className="btn-secondary" onClick={cancelEdit}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* REGISTERED STUDENTS PORTAL TABLE */}
        <section className="card">
          <div className="table-toolbar">
            <h2>Registered Students</h2>
            <div className="toolbar-controls">
              <input
                type="search"
                className="search-input"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search username, year, dept..."
                aria-label="Search registered students"
              />
              <button
                type="button"
                className="btn-secondary"
                onClick={fetchStudents}
                disabled={loadingList}
              >
                Refresh
              </button>
            </div>
          </div>

          {loadingList ? (
            <p className="empty-state">Loading registered students...</p>
          ) : filteredStudents.length === 0 ? (
            <p className="empty-state">
              {students.length === 0
                ? 'No students registered yet. Use the form on the left to add one.'
                : 'No matching students found.'}
            </p>
          ) : (
            <div className="table-wrap">
              <table className="students-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Username</th>
                    <th>Year</th>
                    <th>Department</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr
                      key={student.id}
                      className={editingId === student.id ? 'row-editing' : ''}
                    >
                      <td>#{student.id}</td>
                      <td>{student.username}</td>
                      <td>Year {student.year}</td>
                      <td>{student.department}</td>
                      <td className="actions-cell">
                        <button
                          type="button"
                          className="btn-edit"
                          onClick={() => startEdit(student)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-delete"
                          onClick={() => handleDelete(student)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export default App