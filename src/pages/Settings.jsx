
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import './Settings.css'

function Settings() {
  const [user, setUser] = useState(null)
  const [business, setBusiness] = useState(null)
  const [businessName, setBusinessName] = useState('')
  const [ownerName, setOwnerName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [address, setAddress] = useState('')
  const [currency, setCurrency] = useState('INR')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadSettings()
  }, [])

  async function loadSettings() {
    setLoading(true)
    setMessage('')

    const { data: authData, error: authError } =
      await supabase.auth.getUser()

    if (authError || !authData.user) {
      setMessage('Unable to load account information.')
      setLoading(false)
      return
    }

    const currentUser = authData.user
    setUser(currentUser)

    setEmail(currentUser.email || '')
    setOwnerName(currentUser.user_metadata?.full_name || '')

    const { data: businessData, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('owner_id', currentUser.id)
      .limit(1)
      .maybeSingle()

    if (error) {
      console.error(error)
      setMessage('Unable to load business information.')
    } else if (businessData) {
      setBusiness(businessData)
      setBusinessName(businessData.business_name || '')
      setPhone(businessData.phone || '')
      setAddress(businessData.address || '')
      setCurrency(businessData.currency || 'INR')
    }

    setLoading(false)
  }

  async function handleSave(e) {
    e.preventDefault()

    if (!business) {
      setMessage('Business information was not found.')
      return
    }

    setSaving(true)
    setMessage('')

    const { error: profileError } = await supabase.auth.updateUser({
      data: {
        full_name: ownerName
      }
    })

    if (profileError) {
      setMessage(profileError.message)
      setSaving(false)
      return
    }

    const { error: businessError } = await supabase
      .from('businesses')
      .update({
        business_name: businessName,
        phone,
        address,
        currency
      })
      .eq('id', business.id)
      .eq('owner_id', user.id)

    if (businessError) {
      setMessage(businessError.message)
    } else {
      setMessage('Settings saved successfully!')
      await loadSettings()
    }

    setSaving(false)
  }

  async function handlePasswordUpdate() {
    const newPassword = window.prompt(
      'Enter your new password (minimum 8 characters):'
    )

    if (!newPassword) return

    if (newPassword.length < 8) {
      setMessage('Password must contain at least 8 characters.')
      return
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword
    })

    setMessage(
      error
        ? error.message
        : 'Password updated successfully!'
    )
  }

  async function handleLogout() {
    const confirmed = window.confirm(
      'Are you sure you want to sign out?'
    )

    if (!confirmed) return

    const { error } = await supabase.auth.signOut()

    if (error) {
      setMessage(error.message)
    }
  }

  if (loading) {
    return <div className="settings-loading">Loading settings...</div>
  }

  return (
    <div className="settings-page">

      <header className="settings-header">
        <div>
          <span className="settings-tag">CONTROL CENTRE</span>
          <h1>Settings</h1>
          <p>Manage your business profile and account preferences.</p>
        </div>
        <div className="settings-header-icon">⚙</div>
      </header>

      <form onSubmit={handleSave}>

        <section className="settings-card">

          <div className="settings-section-heading">
            <span className="settings-section-icon">🏢</span>
            <div>
              <h2>Business Profile</h2>
              <p>Manage your petrol station details.</p>
            </div>
          </div>

          <div className="settings-form-grid">

            <div className="settings-field">
              <label>Business Name</label>
              <input
                value={businessName}
                onChange={e => setBusinessName(e.target.value)}
                placeholder="Enter business name"
                required
              />
            </div>

            <div className="settings-field">
              <label>Business Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="Enter phone number"
              />
            </div>

            <div className="settings-field full-width">
              <label>Business Address</label>
              <textarea
                value={address}
                onChange={e => setAddress(e.target.value)}
                placeholder="Enter business address"
                rows="3"
              />
            </div>

          </div>

        </section>

        <section className="settings-card">

          <div className="settings-section-heading">
            <span className="settings-section-icon">👤</span>
            <div>
              <h2>Account Information</h2>
              <p>Manage your owner profile.</p>
            </div>
          </div>

          <div className="settings-form-grid">

            <div className="settings-field">
              <label>Owner Name</label>
              <input
                value={ownerName}
                onChange={e => setOwnerName(e.target.value)}
                placeholder="Enter owner name"
              />
            </div>

            <div className="settings-field">
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                disabled
              />
              <small>Email is managed by your authentication account.</small>
            </div>

          </div>

        </section>

        <section className="settings-card">

          <div className="settings-section-heading">
            <span className="settings-section-icon">🌐</span>
            <div>
              <h2>Business Preferences</h2>
              <p>Choose your display currency.</p>
            </div>
          </div>

          <div className="settings-field">
            <label>Currency</label>
            <select
              value={currency}
              onChange={e => setCurrency(e.target.value)}
            >
              <option value="INR">Indian Rupee (₹ INR)</option>
              <option value="USD">US Dollar ($ USD)</option>
              <option value="EUR">Euro (€ EUR)</option>
            </select>
          </div>

        </section>

        <button
          type="submit"
          className="settings-save"
          disabled={saving || !business}
        >
          {saving ? 'Saving Changes...' : 'Save All Changes →'}
        </button>

      </form>

      <section className="settings-card security-card">

        <div className="settings-section-heading">
          <span className="settings-section-icon">🔐</span>
          <div>
            <h2>Security</h2>
            <p>Protect your FuelNexus account.</p>
          </div>
        </div>

        <div className="security-action">
          <div>
            <strong>Password</strong>
            <p>Update your account password.</p>
          </div>

          <button
            type="button"
            onClick={handlePasswordUpdate}
            className="password-update"
          >
            Update Password
          </button>
        </div>

        <div className="security-action logout-action">
          <div>
            <strong>Sign Out</strong>
            <p>Securely sign out of your account.</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="logout-button"
          >
            Logout →
          </button>
        </div>

      </section>

      {message && (
        <div className="settings-message">
          {message}
        </div>
      )}

      <footer className="settings-footer">
        FuelNexus · Secure Business Management
      </footer>

    </div>
  )
}

export default Settings
