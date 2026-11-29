
import { useEffect, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'

import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import FuelInventory from './pages/FuelInventory'
import Sales from './pages/Sales'
import Transactions from './pages/Transactions'
import Expenses from './pages/Expenses'
import Employees from './pages/Employees'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

import AuthenticatedLayout from './components/AuthenticatedLayout'

import { supabase } from './lib/supabase'
import './App.css'

function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('Session error:', error.message)
      }

      setSession(data?.session ?? null)
      setLoading(false)
    })

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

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
        Loading FuelNexus...
      </div>
    )
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          session
            ? <Navigate to="/dashboard" replace />
            : <Login />
        }
      />

      <Route path="/register" element={<Register />} />

      <Route
        element={
          session
            ? <AuthenticatedLayout />
            : <Navigate to="/" replace />
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/inventory" element={<FuelInventory />} />
        <Route path="/sales" element={<Sales />} />
        <Route path="/transactions" element={<Transactions />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
