import { logger } from '../../utils/logger';
import { useState, useEffect, useMemo } from 'react';
import NetworkModal from '../NetworkModal/NetworkModal';
import { fetchApi } from '../../utils/api';
import { toast } from '../../context/ToastContext';

export default function NetworksManager() {
  const [networks, setNetworks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });

  // Стан для модального вікна
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentNetwork, setCurrentNetwork] = useState(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApi('/networks');
      if (!res.ok) throw new Error("Помилка завантаження мереж");
      const data = await res.json();
      setNetworks(data);
    } catch (err) { logger.error('operation.failed', { error: err, source: 'NetworksManager' }); toast.error(err.message || "Помилка завантаження мереж"); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const openAddModal = () => {
    setCurrentNetwork(null);
    setIsModalOpen(true);
  };

  const openEditModal = (network) => {
    setCurrentNetwork(network);
    setIsModalOpen(true);
  };

  const handleSaveNetwork = async (id, networkData) => {
    try {
      const method = id ? 'PUT' : 'POST';
      const endpoint = id ? `/networks/${id}` : `/networks`;

      const res = await fetchApi(endpoint, {
        method: method,
        body: JSON.stringify(networkData)
      });

      if (!res.ok) throw new Error("Помилка збереження мережі");

      setIsModalOpen(false);
      toast.success(id ? "Мережу оновлено" : "Мережу створено");
      fetchData();
    } catch (err) { logger.error('operation.failed', { error: err, source: 'NetworksManager' }); toast.error(err.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Дійсно видалити цю мережу? Це також відкріпить усі товари від неї!")) return;
    try {
      const res = await fetchApi(`/networks/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error("Помилка видалення мережі");
      toast.success("Мережу видалено");
      fetchData();
    } catch (err) { logger.error('operation.failed', { error: err, source: 'NetworksManager' }); toast.error(err.message || "Помилка видалення"); }
  };

  // Логіка сортування
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedNetworks = useMemo(() => {
    let sortableItems = [...networks];
    if (sortConfig.key) {
      sortableItems.sort((a, b) => {
        const aValue = (a[sortConfig.key] || '').toLowerCase();
        const bValue = (b[sortConfig.key] || '').toLowerCase();

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [networks, sortConfig]);

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return <i className="bi bi-arrow-down-up text-muted ms-2 opacity-25 small"></i>;
    return sortConfig.direction === 'asc' 
      ? <i className="bi bi-sort-alpha-down text-primary ms-2"></i> 
      : <i className="bi bi-sort-alpha-up-alt text-primary ms-2"></i>;
  };

  return (
    <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 mb-4">
      
      {/* Шапка */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h4 className="mb-1 fw-bold text-dark">Мережі та точки продажу</h4>
          <span className="text-muted small">Всього мереж: {networks.length}</span>
        </div>
        
        <div className="d-flex align-items-center gap-2">
          <button 
            className="btn btn-outline-secondary d-flex align-items-center justify-content-center px-3" 
            onClick={fetchData} 
            title="Оновити"
            style={{ height: '38px' }}
          >
            <i className="bi bi-arrow-clockwise"></i>
          </button>
          
          <button 
            className="btn btn-primary d-flex align-items-center px-4" 
            onClick={openAddModal}
            style={{ height: '38px' }}
          >
            <i className="bi bi-plus-lg me-2"></i> Додати мережу
          </button>
        </div>
      </div>

      <NetworkModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSaveNetwork} 
        initialData={currentNetwork} 
      />

      {/* Таблиця */}
      <div className="table-responsive">
        {isLoading && networks.length === 0 ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : (
          <table className="table table-borderless align-middle mb-0 custom-table">
            <thead className="text-muted small border-bottom">
              <tr>
                <th 
                  style={{ width: '40%', paddingBottom: '1rem', cursor: 'pointer' }} 
                  onClick={() => requestSort('name')}
                  className="sortable-header"
                >
                  Назва мережі {getSortIcon('name')}
                </th>
                <th 
                  style={{ width: '45%', paddingBottom: '1rem', cursor: 'pointer' }} 
                  onClick={() => requestSort('address')}
                  className="sortable-header"
                >
                  Адреса {getSortIcon('address')}
                </th>
                <th style={{ width: '15%', paddingBottom: '1rem' }} className="text-end">Дії</th>
              </tr>
            </thead>
            <tbody>
              {sortedNetworks.map(n => (
                <tr key={n._id} className="border-bottom">
                  <td>
                    <span className="fw-semibold text-dark">{n.name}</span>
                  </td>
                  <td>
                    {n.address ? (
                      <span className="text-muted">{n.address}</span>
                    ) : (
                      <span className="text-muted opacity-50 fst-italic">Не вказано</span>
                    )}
                  </td>
                  <td className="text-end">
                    <button 
                      className="btn btn-sm btn-light text-primary border-0 me-2 rounded-circle action-btn" 
                      onClick={() => openEditModal(n)}
                      title="Редагувати"
                    >
                      <i className="bi bi-pencil-square"></i>
                    </button>
                    <button 
                      className="btn btn-sm btn-light text-danger border-0 rounded-circle action-btn" 
                      onClick={() => handleDelete(n._id)}
                      title="Видалити"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
              {sortedNetworks.length === 0 && (
                <tr>
                  <td colSpan="3" className="text-center py-5 text-muted">
                    <i className="bi bi-shop fs-1 d-block mb-2 opacity-50"></i>
                    Мереж ще не додано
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
