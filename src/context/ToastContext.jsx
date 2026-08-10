import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import './Toast.css';

const ToastContext = createContext(null);

let toastListener = null;

export const toast = {
  success: (msg, duration) => toastListener && toastListener({ type: 'success', message: msg, duration }),
  error: (msg, duration) => toastListener && toastListener({ type: 'error', message: msg, duration }),
  warning: (msg, duration) => toastListener && toastListener({ type: 'warning', message: msg, duration }),
  info: (msg, duration) => toastListener && toastListener({ type: 'info', message: msg, duration }),
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(({ type = 'info', message, duration = 4000 }) => {
    if (!message) return;
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message, duration }]);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, [removeToast]);

  useEffect(() => {
    toastListener = showToast;
    return () => {
      toastListener = null;
    };
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      <div className="toast-container position-fixed top-0 end-0 p-3" style={{ zIndex: 1090, pointerEvents: 'none' }}>
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onClose={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    return {
      showToast: (opts) => toastListener && toastListener(opts),
      toast,
    };
  }
  return context;
}

function ToastItem({ toast: { type, message, duration }, onClose }) {
  const icons = {
    success: 'bi-check-circle-fill text-success',
    error: 'bi-exclamation-triangle-fill text-danger',
    warning: 'bi-exclamation-circle-fill text-warning',
    info: 'bi-info-circle-fill text-info',
  };

  const bgClasses = {
    success: 'border-start border-4 border-success bg-white',
    error: 'border-start border-4 border-danger bg-white',
    warning: 'border-start border-4 border-warning bg-white',
    info: 'border-start border-4 border-info bg-white',
  };

  const progressColors = {
    success: '#198754',
    error: '#dc3545',
    warning: '#ffc107',
    info: '#0dcaf0',
  };

  return (
    <div
      className={`toast show align-items-center shadow-lg rounded-3 mb-2 border-0 ${bgClasses[type] || bgClasses.info}`}
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      style={{
        pointerEvents: 'auto',
        minWidth: '280px',
        maxWidth: '380px',
        animation: 'toastSlideIn 0.3s ease-out forwards',
        overflow: 'hidden'
      }}
    >
      <div className="d-flex align-items-center p-3">
        <i className={`bi ${icons[type] || icons.info} fs-4 me-3 flex-shrink-0`}></i>
        <div className="toast-body p-0 me-auto fw-medium text-dark" style={{ fontSize: '0.92rem', lineHeight: '1.4' }}>
          {message}
        </div>
        <button
          type="button"
          className="btn-close shadow-none ms-3 flex-shrink-0"
          onClick={onClose}
          aria-label="Close"
        ></button>
      </div>
      {duration > 0 && (
        <div
          className="toast-progress"
          style={{
            height: '3px',
            backgroundColor: progressColors[type] || progressColors.info,
            animation: `toastProgress ${duration}ms linear forwards`,
          }}
        />
      )}
    </div>
  );
}
