
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './Dashboard.css'

function Dashboard() {
  const navigate = useNavigate()

  const [business, setBusiness] = useState(null)
  const [sales, setSales] = useState([])
  const [inventory, setInventory] = useState([])
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadDashboard()
  }, [])

useEffect(() => {
  if (!business?.id) return

  const channel = supabase
    .channel(`dashboard-live-${business.id}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'sales',
        filter: `business_id=eq.${business.id}`
      },
      () => loadDashboard()
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'fuel_inventory',
        filter: `business_id=eq.${business.id}`
      },
      () => loadDashboard()
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'expenses',
        filter: `business_id=eq.${business.id}`
      },
      () => loadDashboard()
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}, [business?.id])


  async function loadDashboard() {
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

    const [
      salesResult,
      inventoryResult,
      expensesResult
    ] = await Promise.all([
      supabase
        .from('sales')
        .select('*')
        .eq('business_id', businessData.id)
        .order('created_at', { ascending: false }),

      supabase
        .from('fuel_inventory')
        .select('*')
        .eq('business_id', businessData.id),

      supabase
        .from('expenses')
        .select('*')
        .eq('business_id', businessData.id)
        .order('expense_date', { ascending: false })
    ])

    if (salesResult.error) {
      setMessage('Sales: ' + salesResult.error.message)
    } else {
      setSales(salesResult.data || [])
    }

    if (inventoryResult.error) {
      setMessage('Inventory: ' + inventoryResult.error.message)
    } else {
      setInventory(inventoryResult.data || [])
    }

    if (expensesResult.error) {
      setMessage('Expenses: ' + expensesResult.error.message)
    } else {
      setExpenses(expensesResult.data || [])
    }

    setLoading(false)
  }

  const formatMoney = (amount) =>
    '₹' + Number(amount || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    })

  const formatNumber = (number) =>
    Number(number || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    })

  const totalRevenue = sales.reduce(
    (sum, item) => sum + Number(item.total_amount || 0),
    0
  )

  const totalLitres = sales.reduce(
    (sum, item) => sum + Number(item.quantity_liters || 0),
    0
  )

  const totalTransactions = sales.length

  const totalExpenses = expenses.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  )

  const operatingBalance = totalRevenue - totalExpenses

  const petrol = inventory.find(
    item => item.fuel_type?.toLowerCase() === 'petrol'
  )

  const diesel = inventory.find(
    item => item.fuel_type?.toLowerCase() === 'diesel'
  )

  const getStockPercentage = (item) => {
    if (!item || !Number(item.capacity)) return 0

    return Math.min(
      100,
      Math.max(
        0,
        (Number(item.current_stock || 0) /
          Number(item.capacity)) * 100
      )
    )
  }

  const now = new Date()

  const chartMonths = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - 11 + index,
      1
    )

    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: date.toLocaleDateString('en-IN', {
        month: 'short'
      }),
      revenue: 0
    }
  })

  sales.forEach(item => {
    if (!item.created_at) return

    const date = new Date(item.created_at)
    const key = `${date.getFullYear()}-${date.getMonth()}`

    const month = chartMonths.find(item => item.key === key)

    if (month) {
      month.revenue += Number(item.total_amount || 0)
    }
  })

  const highestMonth = Math.max(
    ...chartMonths.map(item => item.revenue),
    0
  )

  const stats = [
    {
      title: 'Total Revenue',
      value: formatMoney(totalRevenue),
      icon: '₹',
      color: 'blue',
      note: 'All recorded sales'
    },
    {
      title: 'Fuel Sold',
      value: formatNumber(totalLitres) + ' L',
      icon: '⛽',
      color: 'purple',
      note: 'Petrol + Diesel'
    },
    {
      title: 'Transactions',
      value: totalTransactions.toLocaleString('en-IN'),
      icon: '⇄',
      color: 'orange',
      note: 'Total recorded sales'
    },
    {
      title: 'Operating Balance',
      value: formatMoney(operatingBalance),
      icon: '↗',
      color: 'green',
      note: 'Revenue minus recorded expenses'
    }
  ]

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        fontSize: '20px',
        fontWeight: 'bold',
        color: '#4f46e5'
      }}>
        Loading FuelNexus Dashboard...
      </div>
    )
  }

  return (
    <div className="dashboard">
      <main className="dashboard-main">

        <header className="topbar">
          <div>
            <p className="breadcrumb">Workspace / Overview</p>
            <h1>Dashboard Overview</h1>
            <p className="header-subtitle">
              Welcome back! Here's what's happening at your station.
            </p>
          </div>

          <div className="topbar-actions">
            <div className="station-selector">
              <span>⛽</span>
              <div>
                <strong>
                  {business?.business_name || 'My Fuel Station'}
                </strong>
                <small>Connected business</small>
              </div>
              <span>⌄</span>
            </div>

            <button
              className="notification"
              onClick={loadDashboard}
              title="Refresh dashboard"
            >
              ↻
            </button>

            <div className="top-avatar">FN</div>
          </div>
        </header>

        {message && (
          <div style={{
            padding: '12px 16px',
            marginBottom: '18px',
            background: '#fff1f2',
            color: '#be123c',
            borderRadius: '10px'
          }}>
            {message}
          </div>
        )}

        <section className="welcome-banner">
          <div>
            <span className="banner-label">
              ✦ YOUR BUSINESS AT A GLANCE
            </span>
            <h2>Powering your business forward.</h2>
            <p>
              Monitor your station performance and make smarter decisions.
            </p>
            <button onClick={() => navigate('/reports')}>
              Explore Reports →
            </button>
          </div>

          <div className="banner-art">
            <div className="banner-circle">⛽</div>
            <div className="banner-glow" />
          </div>
        </section>

        <section className="stats-grid">
          {stats.map(item => (
            <div
              className={`stat-card ${item.color}`}
              key={item.title}
            >
              <div className="stat-top">
                <span>{item.title}</span>
                <div className="stat-icon">{item.icon}</div>
              </div>

              <h2>{item.value}</h2>

              <div className="stat-bottom">
                <span className="stat-change">● Live data</span>
                <span>{item.note}</span>
              </div>
            </div>
          ))}
        </section>

        <section className="analytics-grid">

          <div className="panel revenue-panel">
            <div className="panel-heading">
              <div>
                <h3>Revenue Analytics</h3>
                <p>Actual sales performance</p>
              </div>

              <span className="live-label">● LIVE DATA</span>
            </div>

            <div className="revenue-total">
              {formatMoney(totalRevenue)}
              <span> Total Revenue</span>
            </div>

            <p className="chart-caption">
              Monthly revenue · Last 12 months
            </p>

            <div className="bar-chart">
              {chartMonths.map((month, index) => {
                const height = highestMonth > 0
                  ? (month.revenue / highestMonth) * 100
                  : 0

                return (
                  <div className="bar-column" key={month.key}>
                    <div
                      className={`bar ${
                        index === 11 ? 'highlight-bar' : ''
                      }`}
                      style={{ height: `${height}%` }}
                      title={`${month.label}: ${formatMoney(month.revenue)}`}
                    />

                    <small>{month.label}</small>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="panel inventory-panel">
            <div className="panel-heading">
              <div>
                <h3>Fuel Inventory</h3>
                <p>Actual current stock levels</p>
              </div>

              <span className="live-label">● LIVE DATA</span>
            </div>

            <div className="fuel-stock">
              <div className="fuel-stock-icon petrol-icon">
                ⛽
              </div>

              <div className="fuel-stock-info">
                <div className="fuel-stock-title">
                  <strong>Petrol</strong>
                  <span>
                    {getStockPercentage(petrol).toFixed(0)}%
                  </span>
                </div>

                <h3>
                  {formatNumber(petrol?.current_stock)}{' '}
                  <small>Litres</small>
                </h3>

                <div className="stock-track">
                  <div
                    className="stock-fill petrol-fill"
                    style={{
                      width: `${getStockPercentage(petrol)}%`
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="fuel-stock">
              <div className="fuel-stock-icon diesel-icon">
                ⛽
              </div>

              <div className="fuel-stock-info">
                <div className="fuel-stock-title">
                  <strong>Diesel</strong>
                  <span>
                    {getStockPercentage(diesel).toFixed(0)}%
                  </span>
                </div>

                <h3>
                  {formatNumber(diesel?.current_stock)}{' '}
                  <small>Litres</small>
                </h3>

                <div className="stock-track">
                  <div
                    className="stock-fill diesel-fill"
                    style={{
                      width: `${getStockPercentage(diesel)}%`
                    }}
                  />
                </div>
              </div>
            </div>

            <button
              className="inventory-link"
              onClick={() => navigate('/inventory')}
            >
              View Inventory Details →
            </button>
          </div>

        </section>

        <section className="panel transactions-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Transactions</h3>
              <p>Latest actual sales records</p>
            </div>

            <button
              onClick={() => navigate('/transactions')}
              className="view-all"
            >
              View All →
            </button>
          </div>

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>TRANSACTION ID</th>
                  <th>FUEL TYPE</th>
                  <th>AMOUNT</th>
                  <th>QUANTITY</th>
                  <th>TIME</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>
                {sales.slice(0, 5).length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center' }}>
                      No sales recorded yet.
                    </td>
                  </tr>
                ) : (
                  sales.slice(0, 5).map(txn => (
                    <tr key={txn.id}>
                      <td className="txn-id">
                        #{String(txn.id).slice(0, 8)}
                      </td>

                      <td>{txn.fuel_type}</td>

                      <td className="txn-amount">
                        {formatMoney(txn.total_amount)}
                      </td>

                      <td>
                        {formatNumber(txn.quantity_liters)} L
                      </td>

                      <td>
                        {txn.created_at
                          ? new Date(txn.created_at).toLocaleString(
                              'en-IN',
                              {
                                dateStyle: 'short',
                                timeStyle: 'short'
                              }
                            )
                          : '-'}
                      </td>

                      <td>
                        <span className="status completed">
                          ● Recorded
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <footer className="dashboard-footer">
          <span>
            © 2026 FuelNexus. Intelligent Fuel Station Management.
          </span>
          <span>Connected to your business records</span>
        </footer>

      </main>
    </div>
  )
}

export default Dashboard
