import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { toast } from './context/ToastContext';

import Login from './components/Login/Login';
import AdminLayout from './components/Layout/AdminLayout';

import ProductsManager from './components/ProductsManager/ProductsManager';
import NetworksManager from './components/NetworksManager/NetworksManager';
import NetworkProductsManager from './components/NetworkProductsManager/NetworkProductsManager';

import './App.css';
import 'bootstrap/dist/css/bootstrap.min.css';
import CategoryManager from './components/CategoryManager/CategoryManager';
import UsersManager from './components/UsersManager/UsersManager';
import Dashboard from './components/Dashboard/Dashboard';
import PageTitle from './components/PageTitle';
import AppReleases from './components/AppReleases/AppReleases';

const ProtectedRoute = ({ isAuthenticated, currentUser, allowedRoles, children }) => {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  // Перевірка ролі (User та Guest не мають доступу до Адмінки)
  if (currentUser && (currentUser.role === 'user' || currentUser.role === 'guest')) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && currentUser && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false); 
  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true); 

  useEffect(() => {
    const token = localStorage.getItem('userToken');
    const savedUser = localStorage.getItem('userData');
    if (token && savedUser) {
      const userObj = JSON.parse(savedUser);
      if (userObj.role === 'user' || userObj.role === 'guest') {
        localStorage.removeItem('userToken');
        localStorage.removeItem('userData');
        setIsAuthenticated(false);
        setCurrentUser(null);
      } else {
        setCurrentUser(userObj);
        setIsAuthenticated(true);
      }
    }
    setIsCheckingAuth(false);
  }, []);

  const handleLogin = (user) => {
    if (user.role === 'user' || user.role === 'guest') {
      toast.error("Доступ заборонено: у ролі User немає прав вхід в адмін-панель");
      return;
    }
    setIsAuthenticated(true);
    setCurrentUser(user);
    localStorage.setItem('userData', JSON.stringify(user));
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    localStorage.removeItem('userToken');
    localStorage.removeItem('userData');
    toast.info("Ви успішно вийшли з системи");
  };

  if (isCheckingAuth) return <div className="p-5 text-center text-muted">Завантаження системи...</div>;

  return (
    <BrowserRouter>
      <PageTitle />
      <Routes>
        <Route 
          path="/login" 
          element={
            isAuthenticated 
              ? <Navigate to="/" replace /> 
              : <Login onLogin={handleLogin} />
          } 
        />

        <Route 
          path="/" 
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} currentUser={currentUser}>
              <AdminLayout user={currentUser} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard user={currentUser} />} />
          <Route path="app-releases" element={
            <ProtectedRoute isAuthenticated={isAuthenticated} currentUser={currentUser} allowedRoles={['admin']}>
              <AppReleases />
            </ProtectedRoute>
          } />
          <Route path="products" element={<ProductsManager user={currentUser} />} />
          
          {/* Сторінка категорій — доступна тільки для Admin */}
          <Route path="categories" element={
            <ProtectedRoute isAuthenticated={isAuthenticated} currentUser={currentUser} allowedRoles={['admin']}>
              <CategoryManager user={currentUser} />
            </ProtectedRoute>
          } />
          
          {/* Сторінки, доступні для Admin та Company */}
          <Route path="networks" element={
            <ProtectedRoute isAuthenticated={isAuthenticated} currentUser={currentUser} allowedRoles={['admin', 'company']}>
              <NetworksManager user={currentUser} />
            </ProtectedRoute>
          } />
          
          <Route path="network-products" element={
            <ProtectedRoute isAuthenticated={isAuthenticated} currentUser={currentUser} allowedRoles={['admin', 'company']}>
              <NetworkProductsManager user={currentUser} />
            </ProtectedRoute>
          } />
          
          <Route path="users" element={
            <ProtectedRoute isAuthenticated={isAuthenticated} currentUser={currentUser} allowedRoles={['admin', 'company']}>
              <UsersManager user={currentUser} />
            </ProtectedRoute>
          } />
          
          <Route path="*" element={<div className="p-4"><h2>404 - Сторінку не знайдено</h2></div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
