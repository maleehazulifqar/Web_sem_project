import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import ConfigError from './components/common/ConfigError'
import { configError } from './config/env'
import { clearLegacyStorage } from './lib/legacyStorage'

clearLegacyStorage()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {configError ? (
      <ConfigError message={configError} />
    ) : (
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    )}
  </StrictMode>,
)
