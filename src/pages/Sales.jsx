
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import './Sales.css'

function Sales() {
  const [business, setBusiness] = useState(null)
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  const [fuelType, setFuelType] = useState('Petrol')
  const [quantity, setQuantity] = useState('')
  const [price, setPrice] = useState('')
  const [payment, setPayment] = useState('Cash')

  const total = Number(quantity) * Number(price)

  useEffect(() => {
    loadSales()
  }, [])

  async function loadSales() {
    setLoading(true)

    const { data: userData } = await supabase.auth.getUser()
    const user = userData?.user

    if (!user) {
      setMessage('Please sign in again.')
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
      setMessage('Business not found.')
      setLoading(false)
      return
    }

    setBusiness(businessData)

    const { data, error } = await supabase
      .from('sales')
      .select('*')
      .eq('business_id', businessData.id)
      .order('created_at', { ascending: false })

    if (error) {
      setMessage(error.message)
    } else {
      setSales(data || [])
    }

    setLoading(false)
  }

  async function handleSale(e) {
    e.preventDefault()
    setMessage('')

    if (!business) return

    if (Number(quantity) <= 0 || Number(price) <= 0) {
      setMessage('Enter a valid quantity and price.')
      return
    }

    setSaving(true)

    const { error } = await supabase.rpc('record_fuel_sale', {
      p_business_id: business.id,
      p_fuel_type: fuelType,
      p_quantity: Number(quantity),
      p_price: Number(price),
      p_payment_method: payment
    })

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Sale recorded successfully!')
      setQuantity('')
      setPrice('')
      await loadSales()
    }

    setSaving(false)
  }

  const revenue = sales.reduce(
    (sum, sale) => sum + Number(sale.total_amount),
    0
  )

  const litres = sales.reduce(
    (sum, sale) => sum + Number(sale.quantity_liters),
    0
  )

  if (loading) {
    return <div className="sales-loading">Loading FuelNexus Sales...</div>
  }

  return (
    <div className="sales-page">

      <header className="sales-header">
        <div>
          <span className="sales-tag">FUELNEXUS MANAGEMENT</span>
          <h1>Sales Management</h1>
          <p>Record fuel sales and monitor your business revenue.</p>
        </div>

        <div className="sales-live">
          <span></span> Sales Module Active
        </div>
      </header>

      {message && <div className="sales-message">{message}</div>}

      <section className="sales-stats">
        <div className="sales-stat purple">
          <span>Total Revenue</span>
          <h2>₹{revenue.toLocaleString('en-IN', {
            maximumFractionDigits: 2
          })}</h2>
          <small>Recorded sales</small>
        </div>

        <div className="sales-stat blue">
          <span>Fuel Sold</span>
          <h2>{litres.toLocaleString('en-IN')} L</h2>
          <small>Total recorded litres</small>
        </div>

        <div className="sales-stat pink">
          <span>Total Transactions</span>
          <h2>{sales.length}</h2>
          <small>Successful sales</small>
        </div>
      </section>

      <section className="sale-form-card">
        <div className="sale-form-heading">
          <span>✦ NEW TRANSACTION</span>
          <h2>Record a Fuel Sale</h2>
          <p>Enter the details below to save a new sale.</p>
        </div>

        <form onSubmit={handleSale}>

          <label>Fuel Type</label>
          <select
            value={fuelType}
            onChange={(e) => setFuelType(e.target.value)}
          >
            <option value="Petrol">Petrol</option>
            <option value="Diesel">Diesel</option>
          </select>

          <label>Quantity (Litres)</label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Enter litres sold"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />

          <label>Price per Litre (₹)</label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            placeholder="Enter price per litre"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />

          <label>Payment Method</label>
          <select
            value={payment}
            onChange={(e) => setPayment(e.target.value)}
          >
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Card">Card</option>
          </select>

          <div className="sale-total">
            <span>Total Sale Amount</span>
            <strong>₹{total.toLocaleString('en-IN', {
              maximumFractionDigits: 2
            })}</strong>
          </div>

          <button type="submit" disabled={saving || !business}>
            {saving ? 'Saving Sale...' : '＋ Record Sale'}
          </button>

        </form>
      </section>

      <section className="sales-history">
        <div className="history-heading">
          <div>
            <span>TRANSACTION RECORDS</span>
            <h2>Recent Sales</h2>
          </div>

          <button onClick={loadSales}>↻ Refresh</button>
        </div>

        {sales.length === 0 ? (
          <div className="empty-sales">
            <span>⛽</span>
            <h3>No sales recorded yet</h3>
            <p>Your recorded fuel sales will appear here.</p>
          </div>
        ) : (
          <div className="sales-table-wrapper">
            <table className="sales-table">
              <thead>
                <tr>
                  <th>Fuel</th>
                  <th>Quantity</th>
                  <th>Price/L</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{sale.fuel_type}</td>
                    <td>{sale.quantity_liters} L</td>
                    <td>₹{sale.price_per_liter}</td>
                    <td className="sale-amount">
                      ₹{Number(sale.total_amount).toLocaleString('en-IN')}
                    </td>
                    <td>{sale.payment_method}</td>
                    <td>{new Date(sale.created_at).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </div>
  )
}

export default Sales
