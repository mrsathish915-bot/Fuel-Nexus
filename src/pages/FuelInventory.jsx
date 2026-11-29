
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import './FuelInventory.css'

function FuelInventory() {
  const [business, setBusiness] = useState(null)
  const [inventory, setInventory] = useState([])
  const [loading, setLoading] = useState(true)
  const [quantity, setQuantity] = useState({})
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const started = useRef(false)

  // LOAD BUSINESS AND FUEL INVENTORY
  async function loadInventory() {
    setLoading(true)
    setMessage('')

    try {
      const {
        data: { user },
        error: userError
      } = await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please sign in again.')

      const { data: businesses, error } = await supabase
        .from('businesses')
        .select('*')
        .eq('owner_id', user.id)
        .limit(1)

      if (error) throw error

      let currentBusiness = businesses?.[0]

      // CREATE BUSINESS IF IT DOES NOT EXIST
      if (!currentBusiness) {
        const { data, error: createError } = await supabase
          .from('businesses')
          .insert({
            business_name:
              user.user_metadata?.business_name || 'My Fuel Station',
            owner_id: user.id
          })
          .select()
          .single()

        if (createError) throw createError
        currentBusiness = data
      }

      setBusiness(currentBusiness)

      // LOAD EXISTING STOCK
      const { data: stock, error: stockError } = await supabase
        .from('fuel_inventory')
        .select('*')
        .eq('business_id', currentBusiness.id)

      if (stockError) throw stockError

      let currentStock = stock || []

      // CREATE ONLY MISSING FUEL CATEGORIES
      const missingStock = ['Petrol', 'Diesel']
        .filter(type =>
          !currentStock.some(item => item.fuel_type === type)
        )
        .map(type => ({
          business_id: currentBusiness.id,
          fuel_type: type,
          current_stock: 0,
          capacity: 10000,
          low_stock_threshold: 2000
        }))

      if (missingStock.length > 0) {
        const { error: insertError } = await supabase
          .from('fuel_inventory')
          .insert(missingStock)

        if (insertError) throw insertError

        const { data: updatedStock, error: reloadError } =
          await supabase
            .from('fuel_inventory')
            .select('*')
            .eq('business_id', currentBusiness.id)

        if (reloadError) throw reloadError

        currentStock = updatedStock || []
      }

      setInventory(currentStock)

    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  // LOAD INVENTORY WHEN PAGE OPENS
  useEffect(() => {
    if (started.current) return

    started.current = true
    loadInventory()
  }, [])

  // ADD FUEL STOCK
  async function addStock(item) {
    const amount = Number(quantity[item.id])
    const currentStock = Number(item.current_stock)
    const capacity = Number(item.capacity)

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage('Enter a valid quantity greater than zero.')
      return
    }

    if (currentStock + amount > capacity) {
      setMessage('Stock cannot exceed tank capacity.')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      const { error } = await supabase
        .from('fuel_inventory')
        .update({
          current_stock: currentStock + amount,
          updated_at: new Date().toISOString()
        })
        .eq('id', item.id)

      if (error) throw error

      setQuantity(prev => ({
        ...prev,
        [item.id]: ''
      }))

      setMessage(`${item.fuel_type} stock updated successfully!`)

      await loadInventory()

    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  // CALCULATE INVENTORY ANALYTICS
  const totalStock = inventory.reduce(
    (sum, item) => sum + Number(item.current_stock),
    0
  )

  const totalCapacity = inventory.reduce(
    (sum, item) => sum + Number(item.capacity),
    0
  )

  const overallPercentage = totalCapacity > 0
    ? (totalStock / totalCapacity) * 100
    : 0

  const lowStockCount = inventory.filter(
    item =>
      Number(item.current_stock) <=
      Number(item.low_stock_threshold)
  ).length

  // LOADING SCREEN
  if (loading) {
    return (
      <div className="inventory-loading">
        Loading inventory...
      </div>
    )
  }

  // INVENTORY DASHBOARD
  return (
    <div className="fuel-inventory-page">

      {/* HEADER */}
      <div className="inventory-header">
        <div>
          <span className="inventory-tag">
            INVENTORY MANAGEMENT
          </span>

          <h1>Fuel Inventory</h1>

          <p>
            Monitor and manage your petrol and diesel stock.
          </p>

          {business && (
            <small>{business.business_name}</small>
          )}
        </div>

        <button onClick={loadInventory} disabled={loading}>
          ↻ Refresh
        </button>
      </div>

      {/* MESSAGE */}
      {message && (
        <div className="inventory-message">
          {message}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="inventory-summary">

        <div>
          <span>Total Fuel Stock</span>
          <h2>{totalStock.toLocaleString()} L</h2>
        </div>

        <div>
          <span>Fuel Categories</span>
          <h2>{inventory.length}</h2>
        </div>

        <div>
          <span>Low Stock Alerts</span>
          <h2>{lowStockCount}</h2>
        </div>

      </div>

      {/* SMART FUEL ANALYTICS */}
      <div className="fuel-analytics">

        <div className="analytics-heading">
          <span>SMART ANALYTICS</span>
          <h2>Fuel Stock Overview</h2>
          <p>
            Stock comparison based on your saved inventory.
          </p>
        </div>

        {/* OVERALL CAPACITY */}
        <div className="analytics-total">
          <div>
            <span>Total Available Fuel</span>
            <h2>{totalStock.toLocaleString()} L</h2>
          </div>

          <div>
            <span>Total Tank Capacity</span>
            <h2>{totalCapacity.toLocaleString()} L</h2>
          </div>

          <div>
            <span>Overall Utilization</span>
            <h2>{overallPercentage.toFixed(1)}%</h2>
          </div>
        </div>

        {/* PETROL AND DIESEL COMPARISON */}
        <div className="analytics-comparison">

          <h3>Fuel Category Comparison</h3>

          {inventory.map(item => {
            const currentStock = Number(item.current_stock)
            const capacity = Number(item.capacity)

            const percentage = capacity > 0
              ? Math.min(100, (currentStock / capacity) * 100)
              : 0

            return (
              <div className="analytics-row" key={item.id}>

                <div className="analytics-label">
                  <strong>{item.fuel_type}</strong>

                  <span>
                    {currentStock.toLocaleString()} L / {capacity.toLocaleString()} L
                  </span>
                </div>

                <div className="analytics-track">
                  <div
                    className={`analytics-fill ${item.fuel_type.toLowerCase()}-fill`}
                    style={{
                      width: `${percentage}%`
                    }}
                  />
                </div>

                <span className="analytics-percent">
                  {percentage.toFixed(1)}% utilized
                </span>

              </div>
            )
          })}

        </div>

      </div>

      {/* PETROL AND DIESEL CARDS */}
      <div className="fuel-cards">

        {inventory.map(item => {
          const currentStock = Number(item.current_stock)
          const capacity = Number(item.capacity)

          const percentage = capacity > 0
            ? Math.min(100, (currentStock / capacity) * 100)
            : 0

          const low =
            currentStock <= Number(item.low_stock_threshold)

          return (
            <div className="fuel-card" key={item.id}>

              <div className="fuel-card-top">

                <div className={`fuel-icon ${item.fuel_type.toLowerCase()}`}>
                  ⛽
                </div>

                <span className={low ? 'stock-alert' : 'stock-normal'}>
                  {low ? '● Low Stock' : '● Healthy Stock'}
                </span>

              </div>

              <h2>{item.fuel_type}</h2>

              <p className="stock-label">
                Available fuel
              </p>

              <div className="stock-number">
                {currentStock.toLocaleString()}
                <small> Litres</small>
              </div>

              {/* STOCK PROGRESS */}
              <div className="inventory-progress">
                <div
                  style={{ width: `${percentage}%` }}
                />
              </div>

              <div className="stock-details">
                <span>
                  {percentage.toFixed(1)}% filled
                </span>

                <span>
                  Capacity: {capacity.toLocaleString()} L
                </span>
              </div>

              {/* ADD STOCK */}
              <div className="stock-entry">

                <label>
                  Add new stock (Litres)
                </label>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Enter quantity"
                  value={quantity[item.id] || ''}
                  onChange={e =>
                    setQuantity(prev => ({
                      ...prev,
                      [item.id]: e.target.value
                    }))
                  }
                />

                <button
                  disabled={saving}
                  onClick={() => addStock(item)}
                >
                  {saving ? 'Saving...' : '+ Add Stock'}
                </button>

              </div>

            </div>
          )
        })}

      </div>

      {/* INVENTORY INFORMATION */}
      <div className="inventory-note">
        <strong>Inventory Information</strong>

        <p>
          Stock figures are stored in your FuelNexus database.
          Update quantities after recording a verified fuel delivery.
          These are not automatic pump readings.
        </p>
      </div>

    </div>
  )
}

export default FuelInventory
