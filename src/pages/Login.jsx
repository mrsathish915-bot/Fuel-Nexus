
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './Login.css'

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const form = e.target

    const { error } = await supabase.auth.signInWithPassword({
      email: form.email.value,
      password: form.password.value
    })

    if (error) {
      setMessage(error.message)
    } else {
      setMessage('Login successful!')
    }

    setLoading(false)
  }

  return (
    <div className="login-page">
      <div className="login-background-shape shape-one"></div>
      <div className="login-background-shape shape-two"></div>

      <div className="login-wrapper">

        <div className="login-brand">
          <div className="brand-icon">⛽</div>
          <h1>Fuel<span>Nexus</span></h1>
          <h2>Powering Smarter Fuel Management.</h2>
          <p>
            One powerful platform to manage your fuel stations,
            monitor operations and grow your business.
          </p>

          <div className="brand-features">
            <span>✦ Smart Analytics</span>
            <span>✦ Real-time Monitoring</span>
            <span>✦ Business Insights</span>
          </div>
        </div>

        <div className="login-card">
          <div className="login-card-top">
            <span className="welcome-tag">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>Enter your details to continue.</p>
          </div>

          <form onSubmit={handleLogin}>
            <label>Email Address</label>
            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              required
            />

            <div className="password-heading">
              <label>Password</label>
            </div>

            <div className="password-input">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <div className="login-options">
              <label>
                <input type="checkbox" />
                Remember me
              </label>
              <Link to="/forgot-password">Forgot password?</Link>
            </div>

            <button className="login-submit" type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>

          {message && <p className="login-message">{message}</p>}

          <div className="login-divider">
            <span>NEW TO FUELNEXUS?</span>
          </div>

          <p className="register-text">
            Don't have an account? <Link to="/register">Create Account</Link>
          </p>

          <div className="login-security">
            🔒 Secure access to your business dashboard
          </div>
        </div>
      </div>

      <div className="login-footer">
        © 2026 FuelNexus · Intelligent Fuel Station Management
      </div>
    </div>
  )
}

export default Login
