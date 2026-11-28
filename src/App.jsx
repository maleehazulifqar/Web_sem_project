import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Navbar from './components/layout/Navbar'
import Footer from './components/layout/Footer'
import ProtectedRoute from './components/common/ProtectedRoute'

// Pages load on demand, so the storefront is not blocked by the admin code.
const Storefront = lazy(() => import('./pages/Storefront'))
const CustomOrder = lazy(() => import('./pages/CustomOrder'))
const MyOrders = lazy(() => import('./pages/MyOrders'))
const Login = lazy(() => import('./pages/Login'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))

export default function App() {
  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <Suspense fallback={<p className="py-24 text-center font-bold text-espresso/60">Warming up the ovens…</p>}>
        <Routes>
          <Route path="/" element={<Storefront />} />
          <Route path="/custom-order" element={<CustomOrder />} />
          <Route path="/my-orders" element={<ProtectedRoute><MyOrders /></ProtectedRoute>} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Footer />
    </div>
  )
}
