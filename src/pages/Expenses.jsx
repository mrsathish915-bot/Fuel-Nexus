
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import './Expenses.css'

function Expenses() {
  const [business, setBusiness] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  const [form, setForm] = useState({
    title: '',
    category: 'Salary',
    amount: '',
    payment_method: 'Cash',
    expense_date: new Date().toISOString().split('T')[0],
    notes: ''
  })

  useEffect(() => {
    loadExpenses()
  }, [])

  async function loadExpenses() {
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
      .from('expenses')
      .select('*')
      .eq('business_id', businessData.id)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false })

    if (error) {
      setMessage(error.message)
    } else {
      setExpenses(data || [])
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

    const amount = Number(form.amount)

    if (!form.title.trim() || !Number.isFinite(amount) || amount <= 0) {
      setMessage('Enter a valid expense title and amount.')
      return
    }

    if (!business) {
      setMessage('Business information is not available.')
      return
    }

    setSaving(true)

    const { error } = await supabase
      .from('expenses')
      .insert([{
        business_id: business.id,
        title: form.title.trim(),
        category: form.category,
        amount,
        payment_method: form.payment_method,
        expense_date: form.expense_date,
        notes: form.notes.trim() || null
      }])

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Expense recorded successfully!')
      setForm({
        title: '',
        category: 'Salary',
        amount: '',
        payment_method: 'Cash',
        expense_date: new Date().toISOString().split('T')[0],
        notes: ''
      })
      await loadExpenses()
    }

    setSaving(false)
  }

  async function deleteExpense(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this expense?'
    )

    if (!confirmed) return

    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id)

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Expense deleted successfully!')
      await loadExpenses()
    }
  }

  const totalExpenses = useMemo(
    () => expenses.reduce((sum, item) => sum + Number(item.amount), 0),
    [expenses]
  )

  const currentMonthExpenses = useMemo(() => {
    const now = new Date()

    return expenses
      .filter(item => {
        const date = new Date(`${item.expense_date}T00:00:00`)
        return (
          date.getMonth() === now.getMonth() &&
          date.getFullYear() === now.getFullYear()
        )
      })
      .reduce((sum, item) => sum + Number(item.amount), 0)
  }, [expenses])

  const filteredExpenses = useMemo(() => {
    return expenses.filter(item => {
      const matchesSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.category.toLowerCase().includes(search.toLowerCase()) ||
        item.payment_method.toLowerCase().includes(search.toLowerCase())

      const matchesFilter =
        filter === 'All' || item.category === filter

      return matchesSearch && matchesFilter
    })
  }, [expenses, search, filter])

  const categories = [
    'Salary',
    'Electricity',
    'Maintenance',
    'Rent',
    'Transport',
    'Other'
  ]

  if (loading) {
    return <div className="expenses-loading">Loading Expenses...</div>
  }

  return (
    <div className="expenses-page">
      <header className="expenses-header">
        <div>
          <span className="expenses-tag">FINANCIAL MANAGEMENT</span>
          <h1>Expenses Management</h1>
          <p>Track, organize and manage your business expenses.</p>
        </div>
        <div className="expenses-live">
          <span></span> LIVE RECORDS
        </div>
      </header>

      <section className="expense-stats">
        <div className="expense-stat-card purple">
          <div className="expense-stat-icon">₹</div>
          <p>Total Expenses</p>
          <h2>₹{totalExpenses.toLocaleString('en-IN', {
            minimumFractionDigits: 2
          })}</h2>
          <span>All recorded expenses</span>
        </div>

        <div className="expense-stat-card blue">
          <div className="expense-stat-icon">▦</div>
          <p>This Month</p>
          <h2>₹{currentMonthExpenses.toLocaleString('en-IN', {
            minimumFractionDigits: 2
          })}</h2>
          <span>Current month spending</span>
        </div>

        <div className="expense-stat-card green">
          <div className="expense-stat-icon">▤</div>
          <p>Total Records</p>
          <h2>{expenses.length}</h2>
          <span>Saved expense entries</span>
        </div>
      </section>

      {message && (
        <div className="expense-message">{message}</div>
      )}

      <section className="expense-form-card">
        <div className="expense-section-heading">
          <div>
            <span>NEW ENTRY</span>
            <h2>Record a New Expense</h2>
            <p>Enter your business spending details below.</p>
          </div>
          <div className="expense-heading-icon">＋</div>
        </div>

        <form onSubmit={handleSubmit} className="expense-form">
          <div className="expense-field">
            <label>Expense Title</label>
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g. Staff monthly salary"
              required
            />
          </div>

          <div className="expense-field">
            <label>Category</label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
            >
              {categories.map(category => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="expense-field">
            <label>Amount (₹)</label>
            <input
              type="number"
              name="amount"
              value={form.amount}
              onChange={handleChange}
              placeholder="Enter amount"
              min="0.01"
              step="0.01"
              required
            />
          </div>

          <div className="expense-field">
            <label>Payment Method</label>
            <select
              name="payment_method"
              value={form.payment_method}
              onChange={handleChange}
            >
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
            </select>
          </div>

          <div className="expense-field">
            <label>Expense Date</label>
            <input
              type="date"
              name="expense_date"
              value={form.expense_date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="expense-field">
            <label>Notes (Optional)</label>
            <input
              name="notes"
              value={form.notes}
              onChange={handleChange}
              placeholder="Additional details"
            />
          </div>

          <button
            className="expense-submit"
            type="submit"
            disabled={saving}
          >
            {saving ? 'Saving Expense...' : '＋ Record Expense'}
          </button>
        </form>
      </section>

      <section className="expense-history-card">
        <div className="expense-section-heading">
          <div>
            <span>TRANSACTION HISTORY</span>
            <h2>Recent Expenses</h2>
            <p>All your saved business expenses in one place.</p>
          </div>
        </div>

        <div className="expense-filters">
          <input
            type="search"
            placeholder="Search expenses..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="expense-table-wrap">
          <table className="expense-table">
            <thead>
              <tr>
                <th>Expense</th>
                <th>Category</th>
                <th>Date</th>
                <th>Payment</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan="6" className="expense-empty">
                    No expenses found. Add your first expense above.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map(item => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.title}</strong>
                      {item.notes && <small>{item.notes}</small>}
                    </td>
                    <td>
                      <span className="expense-category">
                        {item.category}
                      </span>
                    </td>
                    <td>
                      {new Date(`${item.expense_date}T00:00:00`)
                        .toLocaleDateString('en-IN')}
                    </td>
                    <td>{item.payment_method}</td>
                    <td className="expense-amount">
                      ₹{Number(item.amount).toLocaleString('en-IN', {
                        minimumFractionDigits: 2
                      })}
                    </td>
                    <td>
                      <button
                        className="expense-delete"
                        onClick={() => deleteExpense(item.id)}
                        type="button"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="expense-table-footer">
          Showing {filteredExpenses.length} of {expenses.length} records
        </div>
      </section>
    </div>
  )
}

export default Expenses
