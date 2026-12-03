import { logger } from '../../utils/logger';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchApi } from '../../utils/api';
import './Dashboard.css';

export default function Dashboard({ user }) {
  const navigate = useNavigate();

  const currentUser = user || JSON.parse(localStorage.getItem('userData') || '{}');
  const isCompanyRole = currentUser.role === 'company';
  const userCompany = currentUser.company || '';

  const [stats, setStats] = useState({
    products: 0,
    activeProducts: 0,
    inactiveProducts: 0,
    categories: 0,
    networks: 0,
    users: 0,
  });
  
  const [recentUsers, setRecentUsers] = useState([]);
  const [categoryStats, setCategoryStats] = useState([]);
  const [networkStats, setNetworkStats] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      setIsLoading(true);
      try {
        const [prodRes, catRes, netRes, usersRes, linksRes] = await Promise.all([
          fetchApi('/products?includeInactive=true'),
          fetchApi('/categories'),
          fetchApi('/networks'),
          fetchApi('/users'),
          fetchApi('/network-products')
        ]);

        let products = await prodRes.json();
        const categories = await catRes.json();
        const networks = await netRes.json();
        const users = await usersRes.json();
        const links = await linksRes.json();

        // Для ролі Company відфільтровуємо товари тільки цієї компанії
        if (isCompanyRole && userCompany) {
          products = products.filter(p => p.company && p.company.trim().toLowerCase() === userCompany.trim().toLowerCase());
        }

        const activeCount = products.filter(p => p.isActive !== false).length;
        const inactiveCount = products.length - activeCount;

        // Рахуємо унікальні категорії
        const companyCatIds = new Set();
        products.forEach(p => {
          if (p.category) {
            const catId = typeof p.category === 'object' ? p.category._id : p.category;
            companyCatIds.add(String(catId));
          }
        });

        setStats({
          products: products.length,
          activeProducts: activeCount,
          inactiveProducts: inactiveCount,
          categories: isCompanyRole ? companyCatIds.size : categories.length,
          networks: networks.length,
          users: users.length,
        });

        // 2. Останні користувачі (для Admin)
        if (!isCompanyRole) {
          const sortedUsers = [...users].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
          setRecentUsers(sortedUsers.slice(0, 5));
        }

        // 3. Розподіл товарів за категоріями
        const catCounts = {};
        products.forEach(p => {
          let catName = 'Не визначено';
          if (p.category && typeof p.category === 'object') {
            catName = p.category.translations?.uk || p.category.name_en || 'Не визначено';
          } else if (typeof p.category === 'string') {
            const foundCat = categories.find(c => c._id === p.category);
            if (foundCat) catName = foundCat.translations?.uk || foundCat.name_en;
          }
          catCounts[catName] = (catCounts[catName] || 0) + 1;
        });

        const catStatsArray = Object.keys(catCounts).map(name => ({
          name,
          count: catCounts[name],
          percentage: products.length > 0 ? Math.round((catCounts[name] / products.length) * 100) : 0
        })).sort((a, b) => b.count - a.count);

        setCategoryStats(catStatsArray);

        // 4. Наповненість точок продажу (Топ ТТ) для Admin
        if (!isCompanyRole) {
          const netCounts = {};
          links.forEach(l => {
            if (l.networkId) {
              netCounts[l.networkId] = (netCounts[l.networkId] || 0) + 1;
            }
          });

          const topNetworks = networks.map(n => {
            const count = netCounts[n._id] || 0;
            const percentage = products.length > 0 ? Math.round((count / products.length) * 100) : 0;
            return {
              id: n._id,
              name: n.name,
              address: n.address,
              count,
              percentage
            };
          }).sort((a, b) => b.count - a.count).slice(0, 5);

          setNetworkStats(topNetworks);
        }

      } catch (err) {

        logger.error('operation.failed', { error: err, source: 'Dashboard' });

      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, [isCompanyRole, userCompany]);

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );
  }

  return (
    <div className="container-fluid px-0 mb-5">
      
      {/* Привітання & Швидкі дії */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h3 className="fw-bold text-dark mb-1">
            {isCompanyRole ? `Вітаємо, представник "${userCompany}"! 👋` : 'Вітаємо в панелі управління! 👋'}
          </h3>
          <p className="text-muted mb-0">
            {isCompanyRole ? 'Управління асортиментом товарів вашої компанії.' : 'Аналітика, загальна статистика та швидкий доступ до розділів.'}
          </p>
        </div>

        {/* Швидкі дії */}
        <div className="d-flex align-items-center flex-wrap gap-2">
          <button 
            type="button"
            className="btn dashboard-btn-primary rounded-pill px-3 py-2 d-flex align-items-center shadow-sm"
            onClick={() => navigate('/products')}
          >
            <i className="bi bi-plus-lg me-2"></i> {isCompanyRole ? 'Мої товари' : 'Товари'}
          </button>
          
          {!isCompanyRole && (
            <>
              <button 
                type="button"
                className="btn dashboard-btn-outline rounded-pill px-3 py-2 d-flex align-items-center shadow-sm"
                onClick={() => navigate('/network-products')}
              >
                <i className="bi bi-copy me-2"></i> Асортимент ТТ
              </button>

              <button 
                type="button"
                className="btn dashboard-btn-outline rounded-pill px-3 py-2 d-flex align-items-center shadow-sm"
                onClick={() => navigate('/networks')}
              >
                <i className="bi bi-shop me-2"></i> Мережі
              </button>

              <button 
                type="button"
                className="btn dashboard-btn-outline rounded-pill px-3 py-2 d-flex align-items-center shadow-sm"
                onClick={() => navigate('/users')}
              >
                <i className="bi bi-person-plus-fill me-2"></i> Користувачі
              </button>
            </>
          )}
        </div>
      </div>

      {/* РЯД 1: Віджети KPI */}
      <div className="row g-4 mb-4">
        <div className={isCompanyRole ? "col-12 col-md-6" : "col-12 col-sm-6 col-xl-3"} style={{ cursor: 'pointer' }} onClick={() => navigate('/products')}>
          <div className="dashboard-card stat-card border-0 shadow-sm bg-white rounded-4 p-4 h-100 d-flex align-items-center position-relative overflow-hidden">
            <div className="stat-icon bg-primary bg-opacity-10 text-primary rounded-circle">
              <i className="bi bi-box-seam-fill"></i>
            </div>
            <div className="ms-3 flex-grow-1">
              <p className="text-muted small fw-medium mb-1">{isCompanyRole ? 'Товари компанії' : 'Всього товарів'}</p>
              <div className="d-flex align-items-baseline gap-2">
                <h3 className="fw-bold mb-0 text-dark">{stats.products}</h3>
                <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-2" style={{ fontSize: '0.75rem' }}>
                  {stats.activeProducts} активних
                </span>
              </div>
            </div>
          </div>
        </div>
        
        <div className={isCompanyRole ? "col-12 col-md-6" : "col-12 col-sm-6 col-xl-3"}>
          <div className="dashboard-card stat-card border-0 shadow-sm bg-white rounded-4 p-4 h-100 d-flex align-items-center">
            <div className="stat-icon bg-warning bg-opacity-10 text-warning rounded-circle">
              <i className="bi bi-tags-fill"></i>
            </div>
            <div className="ms-3">
              <p className="text-muted small fw-medium mb-1">{isCompanyRole ? 'Категорій представлено' : 'Категорії товарів'}</p>
              <h3 className="fw-bold mb-0 text-dark">{stats.categories}</h3>
            </div>
          </div>
        </div>

        {!isCompanyRole && (
          <>
            <div className="col-12 col-sm-6 col-xl-3" style={{ cursor: 'pointer' }} onClick={() => navigate('/networks')}>
              <div className="dashboard-card stat-card border-0 shadow-sm bg-white rounded-4 p-4 h-100 d-flex align-items-center">
                <div className="stat-icon bg-success bg-opacity-10 text-success rounded-circle">
                  <i className="bi bi-shop"></i>
                </div>
                <div className="ms-3">
                  <p className="text-muted small fw-medium mb-1">Точки продажу (ТТ)</p>
                  <h3 className="fw-bold mb-0 text-dark">{stats.networks}</h3>
                </div>
              </div>
            </div>

            <div className="col-12 col-sm-6 col-xl-3" style={{ cursor: 'pointer' }} onClick={() => navigate('/users')}>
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
          </>
        )}
      </div>

      {/* РЯД 2: Аналітика категорій та активність */}
      <div className="row g-4 mb-4">
        
        {/* Категорії */}
        <div className={isCompanyRole ? "col-12" : "col-12 col-lg-6"}>
          <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="fw-bold text-dark mb-0 d-flex align-items-center">
                <i className="bi bi-pie-chart-fill text-primary me-2"></i> {isCompanyRole ? 'Розподіл моїх товарів за категоріями' : 'Розподіл за категоріями'}
              </h5>
              <button className="btn btn-sm btn-link text-primary text-decoration-none fw-medium p-0" onClick={() => navigate('/products')}>
                Всі товари &rarr;
              </button>
            </div>

            <div className="category-stats-list">
              {categoryStats.length === 0 ? (
                <div className="text-center py-4 text-muted">Немає даних для відображення</div>
              ) : (
                categoryStats.map((cat, idx) => {
                  const colors = ['bg-primary', 'bg-success', 'bg-warning', 'bg-info', 'bg-danger'];
                  const barColor = colors[idx % colors.length];
                  return (
                    <div className="mb-3" key={cat.name}>
                      <div className="d-flex justify-content-between align-items-center small mb-1">
                        <span className="fw-semibold text-dark">{cat.name}</span>
                        <span className="text-muted">{cat.count} шт. ({cat.percentage}%)</span>
                      </div>
                      <div className="progress" style={{ height: '6px' }}>
                        <div 
                          className={`progress-bar ${barColor} rounded-pill`} 
                          role="progressbar" 
                          style={{ width: `${cat.percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Наповненість ТТ (для Admin) */}
        {!isCompanyRole && (
          <div className="col-12 col-lg-6">
            <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 h-100">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h5 className="fw-bold text-dark mb-0 d-flex align-items-center">
                  <i className="bi bi-trophy text-warning me-2"></i> Топ ТТ за асортиментом
                </h5>
                <button className="btn btn-sm btn-link text-primary text-decoration-none fw-medium p-0" onClick={() => navigate('/network-products')}>
                  Управління асортиментом &rarr;
                </button>
              </div>

              <div className="network-leaderboard">
                {networkStats.map((net, idx) => (
                  <div className="mb-3" key={net.id}>
                    <div className="d-flex justify-content-between align-items-center small mb-1">
                      <span className="fw-semibold text-dark">
                        {idx + 1}. {net.name} <span className="text-muted fw-normal">({net.address})</span>
                      </span>
                      <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill">
                        {net.count} товарів ({net.percentage}%)
                      </span>
                    </div>
                    <div className="progress" style={{ height: '6px' }}>
                      <div 
                        className="progress-bar bg-primary rounded-pill" 
                        role="progressbar" 
                        style={{ width: `${Math.min(net.percentage, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>

      {/* РЯД 3: Останні користувачі (для Admin) */}
      {!isCompanyRole && (
        <div className="row g-4">
          <div className="col-12">
            <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold text-dark mb-0">Останні зарегистрировані користувачі</h5>
                <button className="btn btn-sm btn-link text-primary text-decoration-none fw-medium p-0" onClick={() => navigate('/users')}>
                  Всі користувачі &rarr;
                </button>
              </div>

              <div className="row g-3 recent-users-list">
                {recentUsers.map(u => (
                  <div className="col-12 col-md-6 col-lg-4" key={u._id}>
                    <div className="p-3 border rounded-3 bg-light d-flex align-items-center justify-content-between">
                      <div className="d-flex align-items-center gap-3">
                        <div className="avatar bg-primary text-white rounded-circle d-flex align-items-center justify-content-center fw-bold" style={{ width: '40px', height: '40px' }}>
                          {u.name ? u.name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div>
                          <h6 className="mb-0 fw-semibold text-dark" style={{ fontSize: '0.9rem' }}>{u.name}</h6>
                          <span className="text-muted small d-block">@{u.username}</span>
                        </div>
                      </div>
                      <span className="badge bg-white text-secondary border rounded-pill px-2 py-1 small">
                        {u.role}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
