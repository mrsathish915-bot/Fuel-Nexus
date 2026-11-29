
import { useEffect, useMemo, useState } from 'react'
import jsPDF from 'jspdf'
import { supabase } from '../lib/supabase'
import './Reports.css'

function Reports() {
  const [sales, setSales] = useState([])
  const [expenses, setExpenses] = useState([])
  const [business, setBusiness] = useState(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState('30')

  useEffect(() => {
    loadReports()
  }, [])

  async function loadReports() {
    setLoading(true)

    const { data: authData } = await supabase.auth.getUser()
    const user = authData?.user

    if (!user) {
      setLoading(false)
      return
    }

    const { data: businessData, error: businessError } =
      await supabase
        .from('businesses')
        .select('*')
        .eq('owner_id', user.id)
        .limit(1)
        .maybeSingle()

    if (businessError || !businessData) {
      console.error(businessError)
      setLoading(false)
      return
    }

    setBusiness(businessData)

    const { data: salesData, error: salesError } =
      await supabase
        .from('sales')
        .select('*')
        .eq('business_id', businessData.id)
        .order('created_at', { ascending: false })

    const { data: expensesData, error: expensesError } =
      await supabase
        .from('expenses')
        .select('*')
        .eq('business_id', businessData.id)
        .order('expense_date', { ascending: false })

    if (salesError) console.error(salesError)
    if (expensesError) console.error(expensesError)

    setSales(salesData || [])
    setExpenses(expensesData || [])
    setLoading(false)
  }
const report = useMemo(() => {
  const now = new Date()
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  )

  let cutoff = null
  let endDate = null

  if (period === 'today') {
    cutoff = today
    endDate = new Date(today)
    endDate.setDate(endDate.getDate() + 1)
  } else if (period === 'month') {
    cutoff = new Date(now.getFullYear(), now.getMonth(), 1)
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  } else if (period !== 'all') {
    cutoff = new Date(today)
    cutoff.setDate(cutoff.getDate() - Number(period) + 1)
    endDate = new Date(today)
    endDate.setDate(endDate.getDate() + 1)
  }

  const filteredSales = sales.filter(item => {
    const date = new Date(item.created_at)

    return period === 'all' ||
      (date >= cutoff && date < endDate)
  })

  const filteredExpenses = expenses.filter(item => {
    const date = new Date(`${item.expense_date}T00:00:00`)

    return period === 'all' ||
      (date >= cutoff && date < endDate)
  })

  const revenue = filteredSales.reduce(
    (sum, item) => sum + Number(item.total_amount || 0), 0
  )

  const litres = filteredSales.reduce(
    (sum, item) => sum + Number(item.quantity_liters || 0), 0
  )

  const expenseTotal = filteredExpenses.reduce(
    (sum, item) => sum + Number(item.amount || 0), 0
  )

  const petrol = filteredSales
    .filter(item => item.fuel_type === 'Petrol')
    .reduce((sum, item) => sum + Number(item.quantity_liters || 0), 0)

  const diesel = filteredSales
    .filter(item => item.fuel_type === 'Diesel')
    .reduce((sum, item) => sum + Number(item.quantity_liters || 0), 0)

  return {
    revenue,
    litres,
    expenseTotal,
    petrol,
    diesel,
    profit: revenue - expenseTotal,
    salesCount: filteredSales.length,
    expenseCount: filteredExpenses.length
  }
}, [sales, expenses, period])

const formatMoney = value =>
    `₹${value.toLocaleString('en-IN', {
      maximumFractionDigits: 2
    })}`

  const maxFuel = Math.max(report.petrol, report.diesel, 1)

  function downloadReport() {
    const rows = [
      ['FuelNexus Business Report'],
      ['Business', business?.business_name || 'My Fuel Station'],
      ['Report Period', period === 'all' ? 'All time' : `Last ${period} days`],
      [],
      ['Metric', 'Value'],
      ['Total Revenue', report.revenue],
      ['Fuel Sold (Litres)', report.litres],
      ['Total Expenses', report.expenseTotal],
      ['Operating Balance', report.profit],
      ['Petrol Sold (Litres)', report.petrol],
      ['Diesel Sold (Litres)', report.diesel],
      ['Sales Transactions', report.salesCount],
      ['Expense Records', report.expenseCount]
    ]

    const csv = rows
      .map(row =>
        row.map(value =>
          `"${String(value ?? '').replace(/"/g, '""')}"`
        ).join(',')
      )
      .join('\n')

    const blob = new Blob(
      ['\uFEFF' + csv],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'FuelNexus_Report.csv'
    link.click()

    URL.revokeObjectURL(url)
  }
  function downloadPDF() {
  const doc = new jsPDF()

  const pageWidth = doc.internal.pageSize.getWidth()

  // Header background
  doc.setFillColor(16, 25, 54)
  doc.rect(0, 0, pageWidth, 48, 'F')

  // Business title
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text('FuelNexus', 20, 20)

  doc.setFontSize(11)
  doc.setFont('helvetica', 'normal')
  doc.text('BUSINESS PERFORMANCE REPORT', 20, 30)

  doc.setFontSize(9)
  doc.text(
    business?.business_name || 'My Fuel Station',
    20,
    40
  )

  // Report period
  doc.setTextColor(50, 50, 50)
  doc.setFontSize(11)
  doc.text(
    `Report Period: ${period === 'all' ? 'All time' : `Last ${period} days`}`,
    20,
    62
  )

  // Financial summary heading
  doc.setFontSize(15)
  doc.setFont('helvetica', 'bold')
  doc.text('Financial Summary', 20, 78)

  const cards = [
    ['Total Revenue', formatMoney(report.revenue)],
    ['Total Expenses', formatMoney(report.expenseTotal)],
    ['Operating Balance', formatMoney(report.profit)],
    ['Fuel Sold', `${report.litres} Litres`]
  ]

  let y = 88

  cards.forEach(([label, value], index) => {
    const x = index % 2 === 0 ? 20 : 110
    const cardY = y + Math.floor(index / 2) * 30

    doc.setFillColor(240, 244, 250)
    doc.roundedRect(x, cardY, 80, 23, 3, 3, 'F')

    doc.setFontSize(9)
    doc.setTextColor(90, 90, 90)
    doc.setFont('helvetica', 'normal')
    doc.text(label, x + 5, cardY + 8)

    doc.setFontSize(12)
    doc.setTextColor(25, 45, 85)
    doc.setFont('helvetica', 'bold')
    doc.text(String(value), x + 5, cardY + 17)
  })

  // Fuel details
  doc.setTextColor(30, 30, 30)
  doc.setFontSize(15)
  doc.text('Fuel Sales Details', 20, 165)

  const details = [
    ['Petrol Sold', `${report.petrol} Litres`],
    ['Diesel Sold', `${report.diesel} Litres`],
    ['Sales Transactions', String(report.salesCount)],
    ['Expense Records', String(report.expenseCount)]
  ]

  let detailY = 178

  details.forEach(([label, value]) => {
    doc.setFontSize(11)
    doc.setFont('helvetica', 'normal')
    doc.text(label, 25, detailY)

    doc.setFont('helvetica', 'bold')
    doc.text(value, 185, detailY, { align: 'right' })

    detailY += 12
  })

  // Footer
  doc.setDrawColor(200, 200, 200)
  doc.line(20, 255, 190, 255)

  doc.setFontSize(9)
  doc.setTextColor(120, 120, 120)
  doc.text('Generated by FuelNexus Management System', 20, 265)
  doc.text(
    new Date().toLocaleDateString(),
    190,
    265,
    { align: 'right' }
  )

  doc.save('FuelNexus_Professional_Report.pdf')
}
  if (loading) {
    return <div className="reports-loading">Loading reports...</div>
  }

  if (!business) {
    return (
      <div className="reports-page">
        <h2>Reports unavailable</h2>
        <p>No business account was found.</p>
      </div>
    )
  }

  return (
    <div className="reports-page">

      <header className="reports-header">
        <div>
          <span className="reports-tag">BUSINESS INTELLIGENCE</span>
          <h1>Reports & Analytics</h1>
          <p>Understand your station's financial and sales performance.</p>
        </div>

        <button className="reports-refresh" onClick={loadReports}>
          ↻ Refresh Reports
        </button>
        <button className="reports-refresh" onClick={downloadReport}>
  ↓ Download Report
</button>
<button className="reports-refresh" onClick={downloadPDF}>
  ↓ Download PDF
</button>
      </header>

      <section className="reports-filter">
        <div>
          <strong>Report Period</strong>
          <p>Choose the period for your analysis</p>
        </div>

        <select
          value={period}
onChange={e => setPeriod(e.target.value)}
>
  <option value="today">Today</option>
  <option value="month">This Month</option>
  <option value="7">Last 7 days</option>
  <option value="30">Last 30 days</option>
  <option value="90">Last 90 days</option>
  <option value="all">All time</option>
</select>
      </section>

      <section className="reports-stats">

        <div className="report-card revenue">
          <span className="report-icon">₹</span>
          <p>Total Revenue</p>
          <h2>{formatMoney(report.revenue)}</h2>
          <small>{report.salesCount} sales transactions</small>
        </div>

        <div className="report-card fuel">
          <span className="report-icon">⛽</span>
          <p>Fuel Sold</p>
          <h2>{report.litres.toLocaleString('en-IN')} L</h2>
          <small>Petrol + Diesel</small>
        </div>

        <div className="report-card expenses">
          <span className="report-icon">↗</span>
          <p>Total Expenses</p>
          <h2>{formatMoney(report.expenseTotal)}</h2>
          <small>{report.expenseCount} expense records</small>
        </div>

        <div className="report-card profit">
          <span className="report-icon">✦</span>
          <p>Revenue Minus Expenses</p>
          <h2>{formatMoney(report.profit)}</h2>
          <small>Estimated operating balance</small>
        </div>

      </section>

      <section className="reports-grid">

        <div className="report-panel">
          <div className="report-panel-heading">
            <div>
              <h3>Fuel Sales Breakdown</h3>
              <p>Litres sold by fuel type</p>
            </div>
            <span>⛽</span>
          </div>

          <div className="fuel-breakdown">

            <div className="fuel-breakdown-item">
              <div>
                <strong>Petrol</strong>
                <span>{report.petrol.toLocaleString('en-IN')} L</span>
              </div>

              <div className="report-progress">
                <div
                  className="petrol-progress"
                  style={{
                    width: `${report.petrol / maxFuel * 100}%`
                  }}
                />
              </div>
            </div>

            <div className="fuel-breakdown-item">
              <div>
                <strong>Diesel</strong>
                <span>{report.diesel.toLocaleString('en-IN')} L</span>
              </div>

              <div className="report-progress">
                <div
                  className="diesel-progress"
                  style={{
                    width: `${report.diesel / maxFuel * 100}%`
                  }}
                />
              </div>
            </div>

          </div>

          <div className="fuel-total">
            <span>Total quantity sold</span>
            <strong>{report.litres.toLocaleString('en-IN')} Litres</strong>
          </div>
        </div>

        <div className="report-panel">
          <div className="report-panel-heading">
            <div>
              <h3>Financial Summary</h3>
              <p>Selected period overview</p>
            </div>
            <span>📊</span>
          </div>

          <div className="financial-row">
            <span>Sales Revenue</span>
            <strong className="positive">
              {formatMoney(report.revenue)}
            </strong>
          </div>

          <div className="financial-row">
            <span>Recorded Expenses</span>
            <strong className="negative">
              - {formatMoney(report.expenseTotal)}
            </strong>
          </div>

          <div className="financial-divider" />

          <div className="financial-total">
            <span>Revenue − Expenses</span>
            <strong>{formatMoney(report.profit)}</strong>
          </div>

          <p className="report-disclaimer">
            This is a simple operating balance, not accounting net profit.
            Fuel purchase costs and other costs are not included.
          </p>
        </div>

      </section>

      <section className="report-panel report-note">
        <h3>Report Information</h3>
        <p>
          These reports use sales and expense records saved in your
          FuelNexus database. Add real transactions and expenses to
          keep your reports accurate.
        </p>
      </section>

      <footer className="reports-footer">
        FuelNexus · Business Intelligence & Analytics
      </footer>

    </div>
  )
}

export default Reports
