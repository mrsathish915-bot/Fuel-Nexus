
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import './Transactions.css'

function Transactions() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  useEffect(() => {
    async function loadTransactions() {
      setLoading(true)
      setError('')

      const { data: { user }, error: authError } =
        await supabase.auth.getUser()

      if (authError || !user) {
        setError('Unable to identify your account.')
        setLoading(false)
        return
      }

      const { data: business, error: businessError } =
        await supabase
          .from('businesses')
          .select('id')
          .eq('owner_id', user.id)
          .limit(1)
          .maybeSingle()

      if (businessError || !business) {
        setError('Business account not found.')
        setLoading(false)
        return
      }

      const { data, error: salesError } = await supabase
        .from('sales')
        .select('*')
        .eq('business_id', business.id)
        .order('created_at', { ascending: false })

      if (salesError) {
        setError(salesError.message)
      } else {
        setTransactions(data || [])
      }

      setLoading(false)
    }

    loadTransactions()
  }, [])

  const filteredTransactions = useMemo(() => {
    return transactions.filter((item) => {
      const matchesFilter =
        filter === 'All' || item.fuel_type === filter

      const searchText = search.toLowerCase()

      const matchesSearch = [
        item.id,
        item.fuel_type,
        item.payment_method,
        item.quantity_liters,
        item.total_amount
      ].some(value =>
        String(value).toLowerCase().includes(searchText)
      )

      return matchesFilter && matchesSearch
    })
  }, [transactions, filter, search])

  const totalRevenue = transactions.reduce(
    (sum, item) => sum + Number(item.total_amount), 0
  )

  const totalLitres = transactions.reduce(
    (sum, item) => sum + Number(item.quantity_liters), 0
  )

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount)

  const formatDate = (date) =>
    new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })

  return (
    <div className="transactions-page">

      <div className="transactions-header">
        <div>
          <span className="transactions-tag">BUSINESS MANAGEMENT</span>
          <h1>Transactions Management</h1>
          <p>Track and monitor all your fuel sales transactions.</p>
        </div>

        <div className="transaction-live">
          <span></span> Sales Records
        </div>
      </div>

      <div className="transaction-stats">

        <div className="transaction-stat-card revenue-card">
          <div className="transaction-stat-icon">₹</div>
          <div>
            <p>Total Revenue</p>
            <h2>{formatCurrency(totalRevenue)}</h2>
            <span>From recorded sales</span>
          </div>
        </div>

        <div className="transaction-stat-card litres-card">
          <div className="transaction-stat-icon">⛽</div>
          <div>
            <p>Total Fuel Sold</p>
            <h2>{totalLitres.toLocaleString('en-IN')} L</h2>
            <span>Petrol and Diesel</span>
          </div>
        </div>

        <div className="transaction-stat-card count-card">
          <div className="transaction-stat-icon">⇄</div>
          <div>
            <p>Total Transactions</p>
            <h2>{transactions.length}</h2>
            <span>Recorded sales entries</span>
          </div>
        </div>

      </div>

      <div className="transactions-content">

        <div className="transactions-toolbar">
          <div>
            <h2>Transaction History</h2>
            <p>All your recorded sales in one place.</p>
          </div>

          <div className="transaction-filters">
            <input
              type="text"
              placeholder="Search transactions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Fuel</option>
              <option value="Petrol">Petrol</option>
              <option value="Diesel">Diesel</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="transactions-message">
            Loading transactions...
          </div>
        ) : error ? (
          <div className="transactions-message error-message">
            {error}
          </div>
        ) : (
          <div className="transactions-table-wrapper">
            <table className="transactions-table">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Fuel Type</th>
                  <th>Quantity</th>
                  <th>Price / Litre</th>
                  <th>Total Amount</th>
                  <th>Payment</th>
                  <th>Date & Time</th>
                </tr>
              </thead>

              <tbody>
                {filteredTransactions.length > 0 ? (
                  filteredTransactions.map((item) => (
                    <tr key={item.id}>
                      <td className="transaction-id">
                        #{item.id.slice(0, 8).toUpperCase()}
                      </td>

                      <td>
                        <span className={`fuel-badge ${
                          item.fuel_type === 'Petrol'
                            ? 'petrol-badge'
                            : 'diesel-badge'
                        }`}>
                          {item.fuel_type}
                        </span>
                      </td>

                      <td>{Number(item.quantity_liters).toLocaleString('en-IN')} L</td>

                      <td>{formatCurrency(Number(item.price_per_liter))}</td>

                      <td className="transaction-amount">
                        {formatCurrency(Number(item.total_amount))}
                      </td>

                      <td>
                        <span className="payment-badge">
                          {item.payment_method}
                        </span>
                      </td>

                      <td>{formatDate(item.created_at)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="empty-transactions">
                      No transactions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="transaction-footer">
          Showing {filteredTransactions.length} of {transactions.length} transactions
        </div>

      </div>

    </div>
  )
}

export default Transactions
