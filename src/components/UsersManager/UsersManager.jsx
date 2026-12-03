import { logger } from '../../utils/logger';
import { useState, useEffect, useMemo } from 'react';
import UserModal from '../UserModal/UserModal';
import VisitScheduleModal from '../UserModal/VisitScheduleModal';
import { fetchApi } from '../../utils/api';
import { toast } from '../../context/ToastContext';
import { assertVisitScheduleSaved } from '../../utils/visitSchedule';

export default function UsersManager({ user }) {
  const loggedInUser = user || JSON.parse(localStorage.getItem('userData') || '{}');
  const isCompanyRole = loggedInUser.role === 'company';
  const userCompany = loggedInUser.company || '';

  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Фільтри та сортування
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });
  const [filterRole, setFilterRole] = useState('Всі');
  const [filterCompany, setFilterCompany] = useState('Всі');
  const [searchQuery, setSearchQuery] = useState('');

  // Стан для модального вікна
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [scheduleUser, setScheduleUser] = useState(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApi('/users');
      if (!res.ok) throw new Error("Помилка завантаження користувачів");
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      logger.error('operation.failed', { error: err, source: 'UsersManager' });
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Отримання унікальних компаній для фільтра
  const uniqueCompanies = useMemo(() => {
    return ['Всі', ...new Set(users.map(u => u.company).filter(Boolean))];
  }, [users]);

  const openAddModal = () => { setCurrentUser(null); setIsModalOpen(true); };
  const openEditModal = (u) => { setCurrentUser(u); setIsModalOpen(true); };

  const handleSaveUser = async (id, userData) => {
    try {
      const profileRes = await fetchApi('/users/me', { cache: 'no-store' });
      const profile = await profileRes.json();
      if (!profileRes.ok || !Array.isArray(profile.visitSchedule)) {
        throw new Error('Сервер ще не підтримує графік ТТ. Оновіть і перезапустіть backend. Вибрані дні залишилися у формі.');
      }
      if (isCompanyRole) {
        userData.company = userCompany;
        userData.role = 'user';
      }
      const method = id ? 'PUT' : 'POST';
      const endpoint = id ? `/users/${id}` : `/users`;
      
      const res = await fetchApi(endpoint, {
        method: method,
        body: JSON.stringify(userData)
      });
      
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || "Помилка збереження користувача");
      }
      
      const saved = await res.json();
      assertVisitScheduleSaved(userData.visitSchedule, saved);
      const verification = await fetchApi('/users', { cache: 'no-store' });
      if (!verification.ok) throw new Error('Не вдалося перевірити збереження графіка ТТ. Повторіть спробу.');
      const persistedUsers = await verification.json();
      assertVisitScheduleSaved(userData.visitSchedule, persistedUsers.find(item => item._id === saved._id));
      setUsers(persistedUsers);
      setIsModalOpen(false);
      toast.success(id ? "Користувача оновлено" : "Користувача створено");
      return true;
    } catch (err) { logger.error('operation.failed', { error: err, source: 'UsersManager' }); toast.error(err.message); return false; }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Дійсно видалити цього користувача? Цю дію неможливо скасувати.")) return;
    try {
      const res = await fetchApi(`/users/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error("Помилка видалення");
      toast.success("Акаунт користувача успішно видалено");
      fetchData();
    } catch (err) { logger.error('operation.failed', { error: err, source: 'UsersManager' }); toast.error(err.message || "Помилка видалення акаунта"); }
  };

  // Розумна фільтрація, пошук та сортування
  const processedUsers = useMemo(() => {
    let result = [...users];

    // Фільтрація за компанією для ролі Company (лише їхні користувачі з роллю User)
    if (isCompanyRole && userCompany) {
      result = result.filter(u => u.company && u.company.trim().toLowerCase() === userCompany.trim().toLowerCase() && u.role === 'user');
    } else if (filterCompany !== 'Всі') {
      result = result.filter(u => u.company && u.company.trim().toLowerCase() === filterCompany.trim().toLowerCase());
    }

    // Пошук
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(u => 
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.company && u.company.toLowerCase().includes(q))
      );
    }

    // Фільтр за роллю
    if (filterRole !== 'Всі') {
      result = result.filter(u => u.role === filterRole);
    }

    // Сортування
    if (sortConfig.key) {
      result.sort((a, b) => {
        let aVal = a[sortConfig.key] || '';
        let bVal = b[sortConfig.key] || '';
        if (typeof aVal === 'string') aVal = aVal.toLowerCase();
        if (typeof bVal === 'string') bVal = bVal.toLowerCase();
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [users, filterRole, filterCompany, searchQuery, sortConfig, isCompanyRole, userCompany]);

  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return <i className="bi bi-arrow-down-up opacity-25 ms-1"></i>;
    return sortConfig.direction === 'asc' 
      ? <i className="bi bi-sort-alpha-down text-primary ms-1"></i> 
      : <i className="bi bi-sort-alpha-up-alt text-primary ms-1"></i>;
  };

  // Хелпер для відображення красивих ролей
  const renderRoleBadge = (role) => {
    switch(role) {
      case 'admin': return <span className="badge bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25 rounded-pill px-2 py-1"><i className="bi bi-shield-lock-fill me-1"></i> Admin</span>;
      case 'company': return <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-2 py-1"><i className="bi bi-building me-1"></i> Company</span>;
      case 'user': return <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 rounded-pill px-2 py-1"><i className="bi bi-person-badge me-1"></i> User</span>;
      default: return <span className="badge bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25 rounded-pill px-2 py-1"><i className="bi bi-person me-1"></i> Guest</span>;
    }
  };

  return (
    <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 mb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <h4 className="mb-1 fw-bold text-dark">Користувачі системи</h4>
            {isCompanyRole && (
              <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-3 py-2">
                <i className="bi bi-building me-1"></i> {userCompany}
              </span>
            )}
          </div>
          <span className="text-muted small">
            {isCompanyRole ? `Менеджери точок фірми "${userCompany}": ${processedUsers.length}` : `Всього акаунтів: ${users.length} ${searchQuery || filterRole !== 'Всі' || filterCompany !== 'Всі' ? `(відфільтровано: ${processedUsers.length})` : ''}`}
          </span>
        </div>
        
        <div className="d-flex align-items-center flex-wrap gap-3">
          {/* Пошук */}
          <div className="input-group" style={{ width: '220px' }}>
            <span className="input-group-text bg-white border text-muted"><i className="bi bi-search"></i></span>
            <input 
              type="text" 
              className="form-control border-start-0 shadow-none px-0" 
              placeholder="Пошук (ім'я, логін)..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Фільтр компаній (для Admin) */}
          {!isCompanyRole && (
            <div className="input-group" style={{ width: 'auto' }}>
              <span className="input-group-text bg-white border text-muted"><i className="bi bi-building"></i></span>
              <select 
                className="form-select border shadow-none" 
                value={filterCompany} 
                onChange={(e) => setFilterCompany(e.target.value)}
                style={{ minWidth: '150px', cursor: 'pointer' }}
              >
                <option value="Всі">Всі компанії</option>
                {uniqueCompanies.filter(c => c !== 'Всі').map(comp => (
                  <option key={comp} value={comp}>{comp}</option>
                ))}
              </select>
            </div>
          )}

          {/* Фільтр ролей (тільки для Admin) */}
          {!isCompanyRole && (
            <div className="input-group" style={{ width: 'auto' }}>
              <span className="input-group-text bg-white border text-muted"><i className="bi bi-funnel"></i></span>
              <select 
                className="form-select border shadow-none" 
                value={filterRole} 
                onChange={(e) => setFilterRole(e.target.value)}
                style={{ minWidth: '130px', cursor: 'pointer' }}
              >
                <option value="Всі">Всі ролі</option>
                <option value="admin">Admin</option>
                <option value="company">Company</option>
                <option value="user">User</option>
                <option value="guest">Guest</option>
              </select>
            </div>
          )}

          <button className="btn btn-outline-secondary d-flex align-items-center justify-content-center px-3" onClick={fetchData} title="Оновити" style={{ height: '38px' }}>
            <i className="bi bi-arrow-clockwise"></i>
          </button>
          
          <button className="btn btn-primary d-flex align-items-center px-4" onClick={openAddModal} style={{ height: '38px' }}>
            <i className="bi bi-person-plus-fill me-2"></i> Додати
          </button>
        </div>
      </div>

      {isModalOpen && (
        <UserModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          onSave={handleSaveUser} 
          initialData={currentUser} 
          loggedInUser={loggedInUser}
        />
      )}

      {scheduleUser && <VisitScheduleModal user={scheduleUser} onClose={() => setScheduleUser(null)}
        onSave={patch => handleSaveUser(scheduleUser._id, patch)} />}
      <div className="table-responsive">
        {isLoading && users.length === 0 ? (
          <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
        ) : (
          <table className="table table-borderless align-middle mb-0 custom-table">
            <thead className="text-muted small border-bottom">
              <tr>
                <th style={{ width: '5%', paddingBottom: '1rem' }}></th>
                <th style={{ width: '30%', paddingBottom: '1rem', cursor: 'pointer' }} onClick={() => requestSort('name')} className="sortable-header">Користувач {getSortIcon('name')}</th>
                <th style={{ width: '25%', paddingBottom: '1rem', cursor: 'pointer' }} onClick={() => requestSort('company')} className="sortable-header">Компанія {getSortIcon('company')}</th>
                <th style={{ width: '15%', paddingBottom: '1rem', cursor: 'pointer' }} onClick={() => requestSort('role')} className="sortable-header">Роль {getSortIcon('role')}</th>
                <th style={{ width: '15%', paddingBottom: '1rem' }}>Доступ (Точки)</th>
                <th style={{ width: '10%', paddingBottom: '1rem' }} className="text-end">Дії</th>
              </tr>
            </thead>
            <tbody>
              {processedUsers.map(u => (
                <tr key={u._id} className="border-bottom">
                  <td>
                    <div className="avatar bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold" style={{ width: '40px', height: '40px' }}>
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                  </td>
                  <td>
                    <div className="d-flex flex-column">
                      <span className="fw-semibold text-dark">{u.name}</span>
                      <span className="text-muted small">@{u.username}</span>
                    </div>
                  </td>
                  <td>
                    <span className={u.company ? "text-dark" : "text-muted fst-italic"}>{u.company || '—'}</span>
                  </td>
                  <td>{renderRoleBadge(u.role)}</td>
                  <td>
                    {(u.role === 'admin' || u.canViewAllNetworks) && <span className="badge bg-primary me-1">Усі магазини</span>}
                    {u.networks?.length > 0 ? (
                      <span className="badge bg-light text-secondary border rounded-pill">
                        {u.networks.length} точок
                      </span>
                    ) : (
                      <span className="text-muted small">—</span>
                    )}
                  </td>
                  <td className="text-end">
                    {u.role !== 'guest' && <button className="btn btn-sm btn-outline-primary me-2" onClick={() => setScheduleUser(u)} title="Налаштувати графік ТТ">Графік</button>}
                    <button className="btn btn-sm btn-light text-primary border-0 me-2 rounded-circle action-btn" onClick={() => openEditModal(u)} title="Редагувати">
                      <i className="bi bi-pencil-square"></i>
                    </button>
                    <button className="btn btn-sm btn-light text-danger border-0 rounded-circle action-btn" onClick={() => handleDelete(u._id)} title="Видалити">
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
              {processedUsers.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center py-5 text-muted">
                    <i className="bi bi-people fs-1 d-block mb-2 opacity-25"></i>
                    Нічого не знайдено
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
