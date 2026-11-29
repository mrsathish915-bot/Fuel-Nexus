
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './Register.css'

function Register() {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const form = e.target

    const fullName = form.fullName.value
    const businessName = form.businessName.value
    const email = form.email.value
    const phone = form.phone.value
    const password = form.password.value
    const role = form.role.value

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          business_name: businessName,
          phone,
          role
        }
      }
    })

    if (error) {
      setMessage(error.message)
    } else {
      setMessage(
        'Registration successful! Check your email for verification.'
      )
      form.reset()
    }

    setLoading(false)
  }

  return (
    <div className="register-page">
      <div className="register-card">
        <h1>FuelNexus</h1>
        <p className="register-subtitle">Create your account</p>

        <form onSubmit={handleSubmit}>
          <label>Full Name</label>
          <input name="fullName" type="text"
            placeholder="Enter your full name" required />

          <label>Business Name</label>
          <input name="businessName" type="text"
            placeholder="Enter petrol bunk name" required />

          <label>Email Address</label>
          <input name="email" type="email"
            placeholder="Enter your email" required />

          <label>Phone Number</label>
          <input name="phone" type="tel"
            placeholder="Enter phone number" required />

          <label>Password</label>
          <input name="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Create password"
            minLength="8" required />

          <div className="show-password">
            <input type="checkbox"
              onChange={() => setShowPassword(!showPassword)} />
            <span>Show password</span>
          </div>

          <label>Account Role</label>
          <select name="role" required defaultValue="">
            <option value="" disabled>Select your role</option>
            <option value="owner">Owner</option>
            <option value="manager">Manager</option>
            <option value="employee">Employee</option>
          </select>

          <button type="submit" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        {message && <p>{message}</p>}

        <p className="login-link">
          Already have an account? <Link to="/">Sign in</Link>
        </p>
      </div>
    </div>
  )
}

export default Register
