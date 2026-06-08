import React from 'react';
import { Outlet } from 'react-router-dom'; // <--- ДОДАНО
import Sidebar from './Sidebar';
import Header from '../Header/Header';
import './Layout.css';

const AdminLayout = ({ user, onLogout }) => {
  return (
    <div className="admin-layout">
      <Sidebar user={user} />

      <div className="main-content-wrapper">
        <Header user={user} onLogout={onLogout} />
        
        <main className="main-content">
          {/* Outlet - це місце, куди React Router буде підставляти ваші Manager-и */}
          <Outlet /> 
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;