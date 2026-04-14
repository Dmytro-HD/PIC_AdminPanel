import React from 'react';

export default function Header({ activeTab, setActiveTab }) {
  return (
    <header className="bg-white border-bottom shadow-sm mb-4 sticky-top">
      <div className="container-fluid px-4 py-3 d-flex justify-content-between align-items-center flex-wrap gap-3">
        
        {/* Логотип / Назва */}
        <div className="d-flex align-items-center">
          <span className="h4 mb-0 fw-bold text-dark tracking-wide">
            Адмін<span className="text-primary">Панель</span>
          </span>
        </div>

        {/* Навігація */}
        <nav className="nav gap-2">
          <button 
            className={`btn ${activeTab === 'products' ? 'btn-dark shadow-sm' : 'btn-light text-secondary fw-medium'} rounded-pill px-4`}
            onClick={() => setActiveTab('products')}
          >
            Товари
          </button>
          
          <button 
            className={`btn ${activeTab === 'networks' ? 'btn-dark shadow-sm' : 'btn-light text-secondary fw-medium'} rounded-pill px-4`}
            onClick={() => setActiveTab('networks')}
          >
            Мережі
          </button>
          
          <button 
            className={`btn ${activeTab === 'links' ? 'btn-dark shadow-sm' : 'btn-light text-secondary fw-medium'} rounded-pill px-4`}
            onClick={() => setActiveTab('links')}
          >
            Асортимент точок
          </button>
        </nav>

      </div>
    </header>
  );
}