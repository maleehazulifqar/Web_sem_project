import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Bike, Cloud, LogIn, LogOut, ShieldCheck, ShoppingBag } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import InstallButton from '../common/InstallButton'

const linkClass = ({ isActive }) =>
  `rounded-full px-4 py-2 text-sm font-bold transition-all duration-200 ${
    isActive ? 'bg-crimson text-white shadow-soft' : 'text-espresso hover:bg-strawberry/40'
  }`

const ghostButton = 'flex items-center gap-1 rounded-full px-3 py-2 text-sm font-bold text-espresso transition hover:bg-strawberry/40'

export default function Navbar() {
  const { user, isAdmin, isRider, signOut } = useAuth()
  const { count, setCartOpen, clear } = useCart()
  const navigate = useNavigate()

  const openCart = () => {
    setCartOpen(true)
    if (window.innerWidth >= 1024) {
      navigate('/')
      setTimeout(() => document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' }), 60)
    }
  }

  // Logout clears the session and the cart, then reloads the app so every page's
  // in-memory data (orders, forms, admin lists) is discarded too.
  const handleSignOut = async () => {
    clear()
    await signOut()
    window.location.replace('/')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-strawberry/30 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <Cloud className="h-7 w-7 fill-strawberry text-crimson" />
          <span className="font-display text-2xl font-extrabold text-crimson">Sugar Cloud</span>
        </Link>

        <nav className="flex items-center gap-1">
          {user && !isRider && <NavLink to="/" end className={linkClass}>Shop</NavLink>}
          {user && !isRider && <NavLink to="/custom-order" className={linkClass}>Custom Cake</NavLink>}
          {isRider && (
            <NavLink to="/rider" className={linkClass}>
              <span className="flex items-center gap-1"><Bike className="h-4 w-4" /> Deliveries</span>
            </NavLink>
          )}
          <NavLink to="/track" className={linkClass}>Track</NavLink>
          {user && !isAdmin && !isRider && <NavLink to="/my-orders" className={linkClass}>My Orders</NavLink>}
          {user && <NavLink to="/account" className={linkClass}>Account</NavLink>}
          {isAdmin && (
            <NavLink to="/admin" className={linkClass}>
              <span className="flex items-center gap-1"><ShieldCheck className="h-4 w-4" /> Admin</span>
            </NavLink>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <InstallButton />
          {user ? (
            <>
              <span className="hidden rounded-full bg-strawberry/40 px-3 py-1 text-xs font-bold sm:inline">
                Hi, {user.name.split(' ')[0]}
              </span>
              <button onClick={handleSignOut} className={ghostButton}>
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={ghostButton}>
                <LogIn className="h-4 w-4" /> Login
              </Link>
              <Link to="/login?mode=signup" className="rounded-full bg-crimson px-4 py-2 text-sm font-bold text-white transition hover:scale-105">
                Sign up
              </Link>
            </>
          )}
          {user && !isRider && <button
            onClick={openCart}
            aria-label={`Open cart (${count} items)`}
            className="relative rounded-full bg-crimson p-2.5 text-white shadow-soft transition hover:scale-105"
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-lime text-xs font-bold text-limeink">
                {count}
              </span>
            )}
          </button>}
        </div>
      </div>
    </header>
  )
}
