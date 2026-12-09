import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { installNativeApiBase } from './lib/nativeApi.js'
import App from './App.jsx'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { NotificationProvider } from './context/NotificationContext.jsx'
import { SafeBoundary } from './components/SafeBoundary.jsx'
// Imported for its side effect: start listening for the browser's install prompt at boot.
import './hooks/usePWAInstall.js'
import './index.css'

// Native app only: route /api/... to the deployed server before anything fetches (BUG-010).
installNativeApiBase()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SafeBoundary>
      <AuthProvider>
        <LanguageProvider>
          <ThemeProvider>
            <NotificationProvider>
              <App />
            </NotificationProvider>
          </ThemeProvider>
        </LanguageProvider>
      </AuthProvider>
    </SafeBoundary>
  </StrictMode>,
)



