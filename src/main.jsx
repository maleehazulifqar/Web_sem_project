import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import ErrorBoundary from './components/common/ErrorBoundary'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import ConfigError from './components/common/ConfigError'
import { configError } from './config/env'
import { clearLegacyStorage } from './lib/legacyStorage'

clearLegacyStorage()

// Offline app shell. Production only, so local development is never served from cache.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {configError ? (
      <ConfigError message={configError} />
    ) : (
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <ErrorBoundary><App /></ErrorBoundary>
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    )}
  </StrictMode>,
)
