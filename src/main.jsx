import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ToastProvider } from './context/ToastContext'
import { installGlobalErrorLogging, logger } from './utils/logger'

const removeErrorLogging = installGlobalErrorLogging();
if (import.meta.hot) import.meta.hot.dispose(removeErrorLogging);

createRoot(document.getElementById('root'), {
  onUncaughtError: error => logger.error('react.uncaught_error', { error, isFatal: true }),
  onCaughtError: error => logger.error('react.caught_error', { error }),
  onRecoverableError: error => logger.warn('react.recoverable_error', { error }),
}).render(
  <StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </StrictMode>,
)
