import { useState, useEffect } from 'react';
import { fetchApi } from '../../utils/api';
import './Dashboard.css';

export default function Dashboard({ user }) {
  const [stats, setStats] = useState({
    products: 0,
    categories: 0,
    networks: 0,
    users: 0,
  });
  
  const [recentUsers, setRecentUsers] = useState([]);
  const [categoryStats, setCategoryStats] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      setIsLoading(true);
      try {
        // Завантажуємо всі необхідні дані паралельно для швидкості
        const [prodRes, catRes, netRes, usersRes] = await Promise.all([
          fetchApi('/products'),
          fetchApi('/categories'),
          fetchApi('/networks'),
          fetchApi('/users')
        ]);

        const products = await prodRes.json();
        const categories = await catRes.json();
        const networks = await netRes.json();
        const users = await usersRes.json();

        // 1. Загальна статистика
        setStats({
          products: products.length,
          categories: categories.length,
          networks: networks.length,
          users: users.length,
        });

        // 2. Останні 5 користувачів (припускаємо, що масив вже відсортований бекендом за датою, або сортуємо самі)
        const sortedUsers = [...users].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        setRecentUsers(sortedUsers.slice(0, 5));

        // 3. Розподіл товарів за категоріями (для прогрес-барів)
        const catCounts = {};
        products.forEach(p => {
          let catName = 'Не визначено';
          if (p.category && typeof p.category === 'object') {
            catName = p.category.translations?.uk || p.category.name_en || 'Не визначено';
          } else if (typeof p.category === 'string') {
            // Якщо бекенд не робить populate, шукаємо категорію вручну
            const foundCat = categories.find(c => c._id === p.category);
            if (foundCat) catName = foundCat.translations?.uk || foundCat.name_en;
          }
          catCounts[catName] = (catCounts[catName] || 0) + 1;
        });

        // Перетворюємо об'єкт в масив і сортуємо від найбільшого
        const catStatsArray = Object.keys(catCounts).map(name => ({
          name,
          count: catCounts[name],
          percentage: Math.round((catCounts[name] / products.length) * 100) || 0
        })).sort((a, b) => b.count - a.count);

        setCategoryStats(catStatsArray);

      } catch (err) {
        console.error("Помилка завантаження дашборду:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );
  }

  return (
    <div className="container-fluid px-0 mb-5">
      
      {/* Привітання */}
      <div className="mb-4">
        <h3 className="fw-bold text-dark mb-1">Огляд системи</h3>
        <p className="text-muted">Коротка статистика та аналітика вашого проєкту.</p>
      </div>

      {/* РЯД 1: Віджети KPI */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="dashboard-card stat-card border-0 shadow-sm bg-white rounded-4 p-4 h-100 d-flex align-items-center">
            <div className="stat-icon bg-primary bg-opacity-10 text-primary rounded-circle">
              <i className="bi bi-box-seam-fill"></i>
            </div>
            <div className="ms-3">
              <p className="text-muted small fw-medium mb-1">Всього товарів</p>
              <h3 className="fw-bold mb-0 text-dark">{stats.products}</h3>
            </div>
          </div>
        </div>
        
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="dashboard-card stat-card border-0 shadow-sm bg-white rounded-4 p-4 h-100 d-flex align-items-center">
            <div className="stat-icon bg-success bg-opacity-10 text-success rounded-circle">
              <i className="bi bi-shop"></i>
            </div>
            <div className="ms-3">
              <p className="text-muted small fw-medium mb-1">Точки продажу</p>
              <h3 className="fw-bold mb-0 text-dark">{stats.networks}</h3>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="dashboard-card stat-card border-0 shadow-sm bg-white rounded-4 p-4 h-100 d-flex align-items-center">
            <div className="stat-icon bg-warning bg-opacity-10 text-warning rounded-circle">
              <i className="bi bi-tags-fill"></i>
            </div>
            <div className="ms-3">
              <p className="text-muted small fw-medium mb-1">Активні категорії</p>
              <h3 className="fw-bold mb-0 text-dark">{stats.categories}</h3>
            </div>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="dashboard-card stat-card border-0 shadow-sm bg-white rounded-4 p-4 h-100 d-flex align-items-center">
            <div className="stat-icon bg-info bg-opacity-10 text-info rounded-circle">
              <i className="bi bi-people-fill"></i>
            </div>
            <div className="ms-3">
              <p className="text-muted small fw-medium mb-1">Користувачі</p>
              <h3 className="fw-bold mb-0 text-dark">{stats.users}</h3>
            </div>
          </div>
        </div>
      </div>

      {/* РЯД 2: Аналітика та Списки */}
      <div className="row g-4">
        
        {/* Графік розподілу категорій */}
        <div className="col-12 col-lg-7">
          <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 h-100">
            <h5 className="fw-bold text-dark mb-4">Розподіл товарів за категоріями</h5>
            
            <div className="category-stats-list">
              {categoryStats.length > 0 ? categoryStats.map((cat, index) => (
                <div className="mb-4" key={index}>
                  <div className="d-flex justify-content-between align-items-end mb-1">
                    <span className="fw-medium text-dark small">{cat.name}</span>
                    <span className="text-muted small">{cat.count} шт. ({cat.percentage}%)</span>
                  </div>
                  <div className="progress" style={{ height: '8px' }}>
                    <div 
                      className={`progress-bar rounded-pill ${index === 0 ? 'bg-primary' : index === 1 ? 'bg-success' : index === 2 ? 'bg-warning' : 'bg-info'}`} 
                      role="progressbar" 
                      style={{ width: `${cat.percentage}%` }} 
                      aria-valuenow={cat.percentage} 
                      aria-valuemin="0" 
                      aria-valuemax="100"
                    ></div>
                  </div>
                </div>
              )) : (
                <div className="text-muted text-center py-4">Немає даних для відображення</div>
              )}
            </div>
          </div>
        </div>

        {/* Останні користувачі */}
        <div className="col-12 col-lg-5">
          <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 h-100">
            <h5 className="fw-bold text-dark mb-4">Нові користувачі</h5>
            
            <div className="recent-users-list d-flex flex-column gap-3">
              {recentUsers.length > 0 ? recentUsers.map(u => (
                <div className="d-flex align-items-center p-3 bg-light rounded-3 border border-light" key={u._id}>
                  <div className="avatar bg-white shadow-sm text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold" style={{ width: '42px', height: '42px', flexShrink: 0 }}>
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="ms-3 flex-grow-1">
                    <h6 className="mb-0 fw-semibold text-dark">{u.name}</h6>
                    <p className="mb-0 text-muted small">@{u.username} • <span className="text-primary">{u.role}</span></p>
                  </div>
                </div>
              )) : (
                <div className="text-muted text-center py-4">Список порожній</div>
              )}
            </div>
            
            {stats.users > 5 && (
              <div className="mt-4 text-center">
                {/* Оскільки ви використовуєте react-router-dom, в ідеалі тут має бути <Link to="/users"> */}
                <span className="text-primary fw-medium" style={{ cursor: 'pointer' }}>Всі користувачі <i className="bi bi-arrow-right ms-1"></i></span>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}