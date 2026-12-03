import { useState } from 'react';
import './Login.css';
import { fetchApi } from '../../utils/api';
import { logger } from '../../utils/logger';

const Login = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetchApi('/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      }, { authenticated: false });
      
      const data = await response.json();

      if (response.ok) {
        if (data.role === 'user' || data.role === 'guest') {
          setError('Доступ заборонено: у вашої ролі немає прав для входу в панель адміністрування');
          return;
        }

        localStorage.setItem('userToken', data.token);
        localStorage.setItem('userData', JSON.stringify(data));
        
        onLogin(data); 
      } else {
        setError(data.message || 'Помилка доступу: перевірте ім\'я користувача та пароль');
      }
    } catch (err) {
      logger.error('auth.login.failed', { error: err, source: 'Login' });
      setError('Сервер не відповідає. Зачекайте декілька секунд і спробуйте знову.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-bg-glow-1"></div>
      <div className="login-bg-glow-2"></div>

      <div className="login-card">
        
        {/* Логотип та бренд */}
        <div className="text-center mb-4">
          <div className="login-brand-icon">
            <i className="bi bi-hexagon-fill"></i>
          </div>
          <h2 className="login-title mb-1">Retail Net</h2>
          <p className="login-subtitle mb-0">Панель адміністрування та аналітики</p>
        </div>
        
        {/* Повідомлення про помилку */}
        {error && (
          <div className="alert alert-danger border-0 rounded-3 shadow-sm d-flex align-items-center mb-4 p-3" role="alert" style={{ fontSize: '0.9rem' }}>
            <i className="bi bi-exclamation-triangle-fill fs-5 me-2 flex-shrink-0"></i>
            <div>{error}</div>
          </div>
        )}

        {/* Форма авторизації */}
        <form onSubmit={handleSubmit}>
          
          {/* Логін */}
          <div className="mb-3">
            <label className="form-label text-muted small fw-medium mb-1">Ім'я користувача</label>
            <div className="login-field">
              <i className="bi bi-person-fill login-field-icon"></i>
              <input
                type="text"
                className="form-control login-input shadow-none"
                placeholder="Введіть ваш логін"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                disabled={isLoading}
                autoFocus
              />
            </div>
          </div>
          
          {/* Пароль */}
          <div className="mb-4">
            <label className="form-label text-muted small fw-medium mb-1">Пароль</label>
            <div className="login-field">
              <i className="bi bi-lock-fill login-field-icon"></i>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control login-input shadow-none pe-5"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? 'Приховати пароль' : 'Показати пароль'}
              >
                <i className={`bi ${showPassword ? 'bi-eye-slash-fill' : 'bi-eye-fill'}`}></i>
              </button>
            </div>
          </div>
          
          {/* Кнопка входу */}
          <button 
            type="submit" 
            className="btn btn-primary w-100 login-submit-btn text-white d-flex align-items-center justify-content-center"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                Вхід у систему...
              </>
            ) : (
              <>
                Увійти <i className="bi bi-arrow-right-short fs-4 ms-1"></i>
              </>
            )}
          </button>

        </form>

        <div className="text-center mt-4">
          <span className="text-muted" style={{ fontSize: '0.78rem' }}>
            © {new Date().getFullYear()} Retail Net. Всі права захищені.
          </span>
        </div>

      </div>
    </div>
  );
};

export default Login;
