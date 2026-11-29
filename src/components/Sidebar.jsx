
import { NavLink, useNavigate } from 'react-router-dom'
import './Sidebar.css'

function Sidebar() {
  const navigate = useNavigate()

  const menu = [
    { icon: '◈', name: 'Overview', path: '/dashboard' },
    { icon: '▣', name: 'Sales', path: '/sales' },
    { icon: '⛽', name: 'Fuel Inventory', path: '/inventory' },
    { icon: '⇄', name: 'Transactions', path: '/transactions' },
    { icon: '₹', name: 'Expenses', path: '/expenses' },
    { icon: '♙', name: 'Employees', path: '/employees' },
    { icon: '▤', name: 'Reports', path: '/reports' },
    { icon: '⚙', name: 'Settings', path: '/settings' }
  ]

  return (
    <aside className="app-sidebar">

      <div className="app-sidebar-logo">
        <div className="app-logo-icon">⛽</div>

        <div>
          <h2>Fuel<span>Nexus</span></h2>
          <small>SMART MANAGEMENT</small>
        </div>
      </div>

      <p className="app-menu-heading">MAIN MENU</p>

      <nav className="app-sidebar-nav">
        {menu.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `app-menu-item ${isActive ? 'active' : ''}`
            }
          >
            <span className="app-menu-icon">{item.icon}</span>
            {item.name}
          </NavLink>
        ))}
      </nav>

      <div className="app-sidebar-bottom">

        <div className="app-upgrade-card">
          <span>✦ PREMIUM EXPERIENCE</span>
          <h3>Manage smarter.</h3>
          <p>Power your station with intelligent insights.</p>
        </div>

        <button
          className="app-profile"
          onClick={() => navigate('/settings')}
        >
          <div className="app-profile-avatar">FN</div>

          <div>
            <strong>Station Owner</strong>
            <small>Administrator</small>
          </div>

          <span>⚙</span>
        </button>

      </div>

    </aside>
  )
}

export default Sidebar
