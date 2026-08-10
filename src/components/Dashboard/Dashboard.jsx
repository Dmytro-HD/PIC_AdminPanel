import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchApi } from '../../utils/api';
import './Dashboard.css';

export default function Dashboard({ user }) {
  const navigate = useNavigate();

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

        const products = await prodRes.json();
        const categories = await catRes.json();
        const networks = await netRes.json();
        const users = await usersRes.json();
        const links = await linksRes.json();

        const activeCount = products.filter(p => p.isActive !== false).length;
        const inactiveCount = products.length - activeCount;

        setStats({
          products: products.length,
          activeProducts: activeCount,
          inactiveProducts: inactiveCount,
          categories: categories.length,
          networks: networks.length,
          users: users.length,
        });

        // 2. Останні користувачі
        const sortedUsers = [...users].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        setRecentUsers(sortedUsers.slice(0, 5));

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

        // 4. Наповненість точок продажу (Топ ТТ за асортиментом)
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
      
      {/* Привітання & Швидкі дії */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h3 className="fw-bold text-dark mb-1">Вітаємо в панелі управління! 👋</h3>
          <p className="text-muted mb-0">Аналітика, загальна статистика та швидкий доступ до розділів.</p>
        </div>

        {/* Швидкі дії */}
        <div className="d-flex align-items-center flex-wrap gap-2">
          <button 
            className="btn btn-primary rounded-pill px-3 py-2 d-flex align-items-center shadow-sm"
            onClick={() => navigate('/products')}
          >
            <i className="bi bi-plus-lg me-2"></i> Товари
          </button>
          
          <button 
            className="btn btn-outline-primary rounded-pill px-3 py-2 d-flex align-items-center bg-white shadow-sm"
            onClick={() => navigate('/network-products')}
          >
            <i className="bi bi-copy me-2"></i> Асортимент ТТ
          </button>

          <button 
            className="btn btn-outline-secondary rounded-pill px-3 py-2 d-flex align-items-center bg-white shadow-sm"
            onClick={() => navigate('/networks')}
          >
            <i className="bi bi-shop me-2"></i> Мережі
          </button>

          <button 
            className="btn btn-outline-secondary rounded-pill px-3 py-2 d-flex align-items-center bg-white shadow-sm"
            onClick={() => navigate('/users')}
          >
            <i className="bi bi-person-plus-fill me-2"></i> Користувачі
          </button>
        </div>
      </div>

      {/* РЯД 1: Віджети KPI */}
      <div className="row g-4 mb-4">
        <div className="col-12 col-sm-6 col-xl-3" style={{ cursor: 'pointer' }} onClick={() => navigate('/products')}>
          <div className="dashboard-card stat-card border-0 shadow-sm bg-white rounded-4 p-4 h-100 d-flex align-items-center position-relative overflow-hidden">
            <div className="stat-icon bg-primary bg-opacity-10 text-primary rounded-circle">
              <i className="bi bi-box-seam-fill"></i>
            </div>
            <div className="ms-3 flex-grow-1">
              <p className="text-muted small fw-medium mb-1">Всього товарів</p>
              <div className="d-flex align-items-baseline gap-2">
                <h3 className="fw-bold mb-0 text-dark">{stats.products}</h3>
                <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-2" style={{ fontSize: '0.75rem' }}>
                  {stats.activeProducts} активних
                </span>
              </div>
            </div>
          </div>
        </div>
        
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

        <div className="col-12 col-sm-6 col-xl-3" style={{ cursor: 'pointer' }} onClick={() => navigate('/categories')}>
          <div className="dashboard-card stat-card border-0 shadow-sm bg-white rounded-4 p-4 h-100 d-flex align-items-center">
            <div className="stat-icon bg-warning bg-opacity-10 text-warning rounded-circle">
              <i className="bi bi-tags-fill"></i>
            </div>
            <div className="ms-3">
              <p className="text-muted small fw-medium mb-1">Категорії товарів</p>
              <h3 className="fw-bold mb-0 text-dark">{stats.categories}</h3>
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
      </div>

      {/* РЯД 2: Наповненість ТТ та Категорії */}
      <div className="row g-4 mb-4">
        
        {/* Топ ТТ за асортиментом */}
        <div className="col-12 col-lg-6">
          <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="fw-bold text-dark mb-0 d-flex align-items-center">
                <i className="bi bi-trophy text-warning me-2"></i> Топ ТТ за асортиментом
              </h5>
              <button className="btn btn-sm btn-link text-primary text-decoration-none fw-medium p-0" onClick={() => navigate('/network-products')}>
                Управління асортиментом <i className="bi bi-arrow-right"></i>
              </button>
            </div>

            <div className="network-stats-list d-flex flex-column gap-3">
              {networkStats.length > 0 ? networkStats.map((net, index) => (
                <div key={net.id} className="p-3 bg-light rounded-3 border">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div>
                      <span className="fw-semibold text-dark me-2">{index + 1}. {net.name}</span>
                      {net.address && <span className="text-muted small">({net.address})</span>}
                    </div>
                    <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 px-2 py-1 rounded-pill">
                      {net.count} товарів ({net.percentage}%)
                    </span>
                  </div>
                  <div className="progress" style={{ height: '6px' }}>
                    <div 
                      className="progress-bar rounded-pill bg-primary" 
                      role="progressbar" 
                      style={{ width: `${net.percentage}%` }} 
                    ></div>
                  </div>
                </div>
              )) : (
                <div className="text-muted text-center py-4">Немає точок продажу</div>
              )}
            </div>
          </div>
        </div>

        {/* Розподіл товарів за категоріями */}
        <div className="col-12 col-lg-6">
          <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="fw-bold text-dark mb-0">Розподіл за категоріями</h5>
              <button className="btn btn-sm btn-link text-primary text-decoration-none fw-medium p-0" onClick={() => navigate('/categories')}>
                Всі категорії <i className="bi bi-arrow-right"></i>
              </button>
            </div>
            
            <div className="category-stats-list">
              {categoryStats.length > 0 ? categoryStats.map((cat, index) => (
                <div className="mb-3" key={index}>
                  <div className="d-flex justify-content-between align-items-end mb-1">
                    <span className="fw-medium text-dark small">{cat.name}</span>
                    <span className="text-muted small">{cat.count} шт. ({cat.percentage}%)</span>
                  </div>
                  <div className="progress" style={{ height: '8px' }}>
                    <div 
                      className={`progress-bar rounded-pill ${index === 0 ? 'bg-primary' : index === 1 ? 'bg-success' : index === 2 ? 'bg-warning' : 'bg-info'}`} 
                      role="progressbar" 
                      style={{ width: `${cat.percentage}%` }} 
                    ></div>
                  </div>
                </div>
              )) : (
                <div className="text-muted text-center py-4">Немає категорій</div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* РЯД 3: Нові користувачі */}
      <div className="row g-4">
        <div className="col-12">
          <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="fw-bold text-dark mb-0">Останні зареєстровані користувачі</h5>
              <button className="btn btn-sm btn-link text-primary text-decoration-none fw-medium p-0" onClick={() => navigate('/users')}>
                Всі користувачі <i className="bi bi-arrow-right"></i>
              </button>
            </div>
            
            <div className="row g-3">
              {recentUsers.length > 0 ? recentUsers.map(u => (
                <div className="col-12 col-md-6 col-lg-4 col-xl-2-4" key={u._id}>
                  <div className="d-flex align-items-center p-3 bg-light rounded-3 border h-100">
                    <div className="avatar bg-white shadow-sm text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold me-3" style={{ width: '42px', height: '42px', flexShrink: 0 }}>
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="overflow-hidden">
                      <h6 className="mb-0 fw-semibold text-dark text-truncate" title={u.name}>{u.name}</h6>
                      <p className="mb-0 text-muted small text-truncate">@{u.username}</p>
                      <span className="badge bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25 rounded-pill px-2 py-0 mt-1" style={{ fontSize: '0.68rem' }}>
                        {u.role}
                      </span>
                    </div>
                  </div>
                </div>
              )) : (
                <div className="text-muted text-center py-4">Список користувачів порожній</div>
              )}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}