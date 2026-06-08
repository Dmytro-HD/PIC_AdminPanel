import React from 'react';
import './Header.css'; // Підключаємо винесені стилі

export default function Header({ user, onLogout }) {
  return (
    <header className="admin-header bg-white border-bottom sticky-top">
      <div className="container-fluid px-4 py-3 d-flex justify-content-between align-items-center gap-3">
        
        <div className="header-title">
          <h5 className="mb-0 fw-bold text-dark">
            Вітаємо, {user?.name || 'Користувач'} 👋
          </h5>
        </div>

        <div className="header-actions d-flex align-items-center gap-3">
          
          {/* <button className="btn btn-light rounded-circle icon-btn text-secondary border-0 position-relative">
            <i className="bi bi-bell-fill header-icon"></i>
            <span className="position-absolute top-0 start-100 translate-middle p-1 bg-primary border border-light rounded-circle">
              <span className="visually-hidden">Нові сповіщення</span>
            </span>
          </button> */}

          <div className="vr mx-1 text-secondary opacity-25"></div>

          <button 
            className="btn btn-outline-danger rounded-pill px-4 fw-medium"
            onClick={onLogout}
          >
            Вийти
          </button>
          
        </div>
      </div>
    </header>
  );
}