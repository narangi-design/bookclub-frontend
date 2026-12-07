import { useState, Suspense } from 'react'
import { NavLink, Outlet, useNavigate, Link, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/useAuth'
import Icon, { type IconName } from '@/components/ui/Icon'
import Spark from '@/components/ui/Spark'
import Monogram from '@/components/ui/Monogram'
import AccountModal from './AccountModal'
import './Layout.scss'

interface NavItem { to: string; label: string; icon: IconName }

const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Общее', icon: 'home' },
  { to: '/books', label: 'Книги', icon: 'books' },
  { to: '/authors', label: 'Авторы', icon: 'authors' },
  { to: '/members', label: 'Участники', icon: 'members' },
  { to: '/stats', label: 'Всякая стата', icon: 'stats' },
  { to: '/polls', label: 'Голосования', icon: 'polls' },
  { to: '/awards', label: 'Премии', icon: 'awards' },
  { to: '/recommendations', label: 'Рекомендации', icon: 'recs' },
]

const bottomMainItems: NavItem[] = [
  { to: '/dashboard', label: 'Главная', icon: 'home' },
  { to: '/books', label: 'Книги', icon: 'books' },
  { to: '/authors', label: 'Авторы', icon: 'authors' },
]

const drawerItems = navItems.filter(i => !bottomMainItems.some(m => m.to === i.to))

export default function Layout() {
  const { user, isAuthed, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [showAccount, setShowAccount] = useState(false)
  const [showDrawer, setShowDrawer] = useState(false)
  const inDrawer = drawerItems.some(i => pathname.startsWith(i.to))

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="shell">
      <aside className="navigation">
        <Link to="/" className="brand"><Spark size={14} />Книжный клуб</Link>
        <nav className="nav">
          {navItems.map(({ to, label, icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}>
              <Icon name={icon} size={18} />{label}
            </NavLink>
          ))}
        </nav>
        {isAuthed ? (
          <div className="account-bar">
            <span className="account-name">{user?.name}</span>
            <div className="account-actions">
              <button className="account-btn" onClick={() => setShowAccount(true)} title="Настройки" aria-label="Настройки"><Icon name="settings" size={18} /></button>
              <button className="account-btn" onClick={handleLogout} title="Выйти" aria-label="Выйти"><Icon name="logout" size={18} /></button>
            </div>
          </div>
        ) : (
          <div className="auth-hint">
            <p className="auth-hint-text">Без входа имена участников зачёркнуты.</p>
            <Link to="/login" className="login-link"><Icon name="login" size={18} />Войти</Link>
          </div>
        )}
      </aside>

      <main className="main" key={pathname}>
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>

      {/* Phone: bottom nav — three main sections, «Ещё» for the rest, account */}
      <nav className="bottom-nav">
        {bottomMainItems.map(({ to, label, icon }) => (
          <NavLink key={to} to={to} onClick={() => setShowDrawer(false)}
            className={({ isActive }) => `bottom-nav-item${isActive ? ' bottom-nav-item--active' : ''}`}>
            <Icon name={icon} size={22} />{label}
          </NavLink>
        ))}
        <button
          className={`bottom-nav-item${showDrawer || inDrawer ? ' bottom-nav-item--active' : ''}`}
          onClick={() => setShowDrawer(v => !v)} aria-expanded={showDrawer}
        >
          <Icon name={showDrawer ? 'close' : 'menu'} size={22} />Ещё
        </button>
        {isAuthed ? (
          <button className="bottom-nav-item" onClick={() => setShowAccount(true)}>
            <Monogram name={user?.name ?? ''} size={22} letters={1} />Аккаунт
          </button>
        ) : (
          <Link to="/login" className="bottom-nav-item bottom-nav-item--login">
            <Icon name="login" size={22} />Войти
          </Link>
        )}
      </nav>

      {showDrawer && (
        <div className="drawer-overlay" onClick={() => setShowDrawer(false)}>
          <div className="drawer" onClick={e => e.stopPropagation()}>
            {drawerItems.map(({ to, label, icon }) => (
              <NavLink key={to} to={to} onClick={() => setShowDrawer(false)}
                className={({ isActive }) => `drawer-link${isActive ? ' drawer-link--active' : ''}`}>
                <Icon name={icon} size={20} />{label}
              </NavLink>
            ))}
          </div>
        </div>
      )}

      {showAccount && <AccountModal onClose={() => setShowAccount(false)} />}
    </div>
  )
}
