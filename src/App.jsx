import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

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

const ProtectedRoute = ({ isAuthenticated, children }) => {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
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
      setCurrentUser(JSON.parse(savedUser));
      setIsAuthenticated(true);
    }
    setIsCheckingAuth(false);
  }, []);

  const handleLogin = (user) => {
    setIsAuthenticated(true);
    setCurrentUser(user);
    localStorage.setItem('userData', JSON.stringify(user));
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    localStorage.removeItem('userToken');
    localStorage.removeItem('userData');
  };

  if (isCheckingAuth) return <div>Завантаження...</div>;

  return (
    <BrowserRouter>
      <Routes>
        <Route 
          path="/login" 
          element={
            isAuthenticated 
              ? <Navigate to="/" replace /> 
              : <div className="app-container d-flex align-items-center min-vh-100 bg-light"><Login apiUrl={import.meta.env.VITE_BACKEND_API_URL} onLogin={handleLogin} /></div>
          } 
        />

        <Route 
          path="/" 
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated}>
              <AdminLayout user={currentUser} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="products" element={<ProductsManager />} />
          <Route path="categories" element={<CategoryManager />} />
          <Route path="networks" element={<NetworksManager />} />
          <Route path="network-products" element={<NetworkProductsManager />} />
          <Route path="users" element={<UsersManager />} />
          
          <Route path="*" element={<div className="p-4"><h2>404 - Сторінку не знайдено</h2></div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;