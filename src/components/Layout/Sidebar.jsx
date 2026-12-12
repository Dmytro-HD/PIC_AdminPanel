// components/Layout/Sidebar.jsx
import React from 'react';
import { NavLink } from 'react-router-dom';
import './Sidebar.css';


const Sidebar = ({ user }) => {
  const menuItems = [
    { path: '/', label: 'Dashboard', icon: 'bi bi-grid-1x2-fill', roles: ['admin', 'company'] },
    { path: '/products', label: 'Products', icon: 'bi bi-box-seam-fill', roles: ['admin', 'company'] },
    { path: '/categories', label: 'Categories', icon: 'bi bi-tags-fill', roles: ['admin'] },
    { path: '/networks', label: 'Networks', icon: 'bi bi-building-fill', roles: ['admin', 'company'] }, 
    { path: '/network-products', label: 'Network Products', icon: 'bi bi-diagram-3-fill', roles: ['admin', 'company'] },
    { path: '/users', label: 'Users', icon: 'bi bi-people-fill', roles: ['admin', 'company'] },
    { path: '/app-releases', label: 'Оновлення APK', icon: 'bi bi-phone-fill', roles: ['admin'] },
  ];

  const visibleMenu = menuItems.filter(item => item.roles.includes(user.role));

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="logo-icon"><i className="bi bi-hexagon-fill"></i></div>
        <h2>Retail Net</h2>
      </div>

      <div className="user-profile">
        <div className="avatar">{user.name.charAt(0)}</div>
        <div className="user-info">
          <p className="user-name">{user.name}</p>
          <span className="user-role">{user.company || 'Admin'}</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {visibleMenu.map(item => (
          <NavLink 
            key={item.path} 
            to={item.path} 
            end={item.path === '/'} 
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <i className={`nav-icon ${item.icon}`}></i>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
