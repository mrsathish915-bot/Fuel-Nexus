
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import './Employees.css'

function Employees() {
  const [business, setBusiness] = useState(null)
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'Employee',
    status: 'Active'
  })

  useEffect(() => {
    loadEmployees()
  }, [])

  async function loadEmployees() {
    setLoading(true)
    setMessage('')

    const { data: authData, error: authError } =
      await supabase.auth.getUser()

    if (authError || !authData.user) {
      setMessage('Please log in again.')
      setLoading(false)
      return
    }

    const { data: businessData, error: businessError } =
      await supabase
        .from('businesses')
        .select('*')
        .eq('owner_id', authData.user.id)
        .limit(1)
        .maybeSingle()

    if (businessError || !businessData) {
      setMessage(businessError?.message || 'Business not found.')
      setLoading(false)
      return
    }

    setBusiness(businessData)

    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .eq('business_id', businessData.id)
      .order('created_at', { ascending: false })

    if (error) {
      setMessage(error.message)
    } else {
      setEmployees(data || [])
    }

    setLoading(false)
  }

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMessage('')

    if (!form.full_name.trim() || !form.phone.trim()) {
      setMessage('Please enter employee name and phone number.')
      return
    }

    if (!business) {
      setMessage('Business information is not available.')
      return
    }

    setSaving(true)

   const { error } = await supabase
  .from('employees')
  .insert([{
    business_id: business.id,
    full_name: form.full_name.trim(),
    email: form.email.trim() || null,
    phone: form.phone.trim(),
    role: form.role,
    status: form.status
  }])

if (error) {
  setMessage(error.message)
} else {
  setMessage('Employee added successfully!')

  setForm({
    full_name: '',
    email: '',
    phone: '',
    role: 'Employee',
    status: 'Active'
  })

  await loadEmployees()
}

    setSaving(false)
  }
  function editEmployee(employee) {
  setEditingId(employee.id)

  setForm({
    full_name: employee.full_name || '',
    email: employee.email || '',
    phone: employee.phone || '',
    role: employee.role || 'Employee',
    status: employee.status || 'Active'
  })

  setMessage('Editing employee details.')

  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  })
}

  async function deleteEmployee(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this employee?'
    )

    if (!confirmed) return

    const { error } = await supabase
      .from('employees')
      .delete()
      .eq('id', id)

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Employee deleted successfully!')
      await loadEmployees()
    }
  }

  async function toggleStatus(employee) {
    const newStatus =
      employee.status === 'Active' ? 'Inactive' : 'Active'

    const { error } = await supabase
      .from('employees')
      .update({ status: newStatus })
      .eq('id', employee.id)

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Employee status updated!')
      await loadEmployees()
    }
  }

  const activeCount = employees.filter(
    employee => employee.status === 'Active'
  ).length

  const managerCount = employees.filter(
    employee => employee.role === 'Manager'
  ).length

  const filteredEmployees = useMemo(() => {
    return employees.filter(employee => {
      const matchesSearch =
        employee.full_name.toLowerCase().includes(search.toLowerCase()) ||
        (employee.email || '').toLowerCase().includes(search.toLowerCase()) ||
        employee.phone.includes(search)

      const matchesFilter =
        filter === 'All' ||
        employee.status === filter ||
        employee.role === filter

      return matchesSearch && matchesFilter
    })
  }, [employees, search, filter])

  if (loading) {
    return <div className="employees-loading">Loading Employees...</div>
  }

  return (
    <div className="employees-page">

      <header className="employees-header">
        <div>
          <span className="employees-tag">TEAM MANAGEMENT</span>
          <h1>Employees Management</h1>
          <p>Manage your petrol station team in one place.</p>
        </div>

        <div className="employees-live">
          <span></span> TEAM RECORDS
        </div>
      </header>

      <section className="employee-stats">
        <div className="employee-stat purple">
          <div className="employee-stat-icon">♙</div>
          <p>Total Employees</p>
          <h2>{employees.length}</h2>
          <span>Registered team members</span>
        </div>

        <div className="employee-stat green">
          <div className="employee-stat-icon">✓</div>
          <p>Active Employees</p>
          <h2>{activeCount}</h2>
          <span>Currently active</span>
        </div>

        <div className="employee-stat blue">
          <div className="employee-stat-icon">♙</div>
          <p>Managers</p>
          <h2>{managerCount}</h2>
          <span>Manager accounts recorded</span>
        </div>
      </section>

      {message && (
        <div className="employee-message">{message}</div>
      )}

      <section className="employee-form-card">
        <div className="employee-section-heading">
          <div>
            <span>NEW TEAM MEMBER</span>
            <h2>Add Employee</h2>
            <p>Enter the employee's basic information.</p>
          </div>

          <div className="employee-heading-icon">＋</div>
        </div>

        <form className="employee-form" onSubmit={handleSubmit}>
          <div className="employee-field">
            <label>Full Name</label>
            <input
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              placeholder="Enter full name"
              required
            />
          </div>

          <div className="employee-field">
            <label>Email Address</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="employee@example.com"
            />
          </div>

          <div className="employee-field">
            <label>Phone Number</label>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="Enter phone number"
              required
            />
          </div>

          <div className="employee-field">
            <label>Role</label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
            >
              <option value="Employee">Employee</option>
              <option value="Manager">Manager</option>
            </select>
          </div>

          <div className="employee-field">
            <label>Status</label>
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <button
            type="submit"
            className="employee-submit"
            disabled={saving}
          >
            {saving ? 'Adding Employee...' : '＋ Add Employee'}
          </button>
        </form>
      </section>

      <section className="employee-history-card">
        <div className="employee-section-heading">
          <div>
            <span>YOUR TEAM</span>
            <h2>Employee Directory</h2>
            <p>View and manage registered employees.</p>
          </div>
        </div>

        <div className="employee-filters">
          <input
            type="search"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
          >
            <option value="All">All Employees</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Manager">Managers</option>
            <option value="Employee">Employees</option>
          </select>
        </div>

        <div className="employee-table-wrap">
          <table className="employee-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Phone</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan="5" className="employee-empty">
                    No employees found. Add your first team member above.
                  </td>
                </tr>
              ) : (
                filteredEmployees.map(employee => (
                  <tr key={employee.id}>
                    <td>
                      <strong>{employee.full_name}</strong>
                      <small>{employee.email || 'No email provided'}</small>
                    </td>

                    <td>{employee.phone}</td>

                    <td>
                      <span className="employee-role">
                        {employee.role}
                      </span>
                    </td>

                    <td>
                      <span className={
                        employee.status === 'Active'
                          ? 'employee-status active'
                          : 'employee-status inactive'
                      }>
                        {employee.status}
                      </span>
                    </td>
<button
  type="button"
  className="employee-toggle"
  onClick={() => editEmployee(employee)}
>
  Edit
</button>
                    <td>
                      <div className="employee-actions">
                        <button
                          type="button"
                          className="employee-toggle"
                          onClick={() => toggleStatus(employee)}
                        >
                          {employee.status === 'Active'
                            ? 'Deactivate'
                            : 'Activate'}
                        </button>

                        <button
                          type="button"
                          className="employee-delete"
                          onClick={() => deleteEmployee(employee.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="employee-table-footer">
          Showing {filteredEmployees.length} of {employees.length} employees
        </div>
      </section>

    </div>
  )
}

export default Employees
