import { logger } from '../../utils/logger';
import { useState, useEffect, useMemo } from 'react';
import { fetchApi } from '../../utils/api';
import { toast } from '../../context/ToastContext';
import CategoryModal from '../CategoryModal/CategoryModal'; 
import './CategoryManager.css';

export default function CategoryManager() {
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sortConfig, setSortConfig] = useState({ key: 'name', direction: 'asc' });

  // Стан для модального вікна
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentCategory, setCurrentCategory] = useState(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApi('/categories');
      if (!res.ok) throw new Error("Помилка завантаження");
      const data = await res.json();
      setCategories(data);
    } catch (err) {
      logger.error('operation.failed', { error: err, source: 'CategoryManager' });

      toast.error("Помилка завантаження категорій");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const openAddModal = () => { setCurrentCategory(null); setIsModalOpen(true); };
  const openEditModal = (cat) => { setCurrentCategory(cat); setIsModalOpen(true); };

  const handleSaveCategory = async (id, catData) => {
    try {
      const method = id ? 'PUT' : 'POST';
      const endpoint = id ? `/categories/${id}` : `/categories`;
      const res = await fetchApi(endpoint, {
        method: method,
        body: JSON.stringify(catData)
      });
      if (!res.ok) throw new Error("Помилка збереження");
      setIsModalOpen(false);
      toast.success(id ? "Категорію оновлено" : "Категорію створено");
      fetchData();
    } catch (err) { logger.error('operation.failed', { error: err, source: 'CategoryManager' }); toast.error(err.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Дійсно видалити цю категорію? Усі товари в цій категорії залишаться без прив'язки.")) return;
    try {
      const res = await fetchApi(`/categories/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error("Помилка видалення");
      toast.success("Категорію видалено");
      fetchData();
    } catch (err) { logger.error('operation.failed', { error: err, source: 'CategoryManager' }); toast.error(err.message || "Помилка видалення"); }
  };

  // Логіка сортування
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedCategories = useMemo(() => {
    let sortableItems = [...categories];
    if (sortConfig.key) {
      sortableItems.sort((a, b) => {
        let aValue, bValue;
        if (sortConfig.key === 'name') {
          aValue = a.name_en?.toLowerCase() || '';
          bValue = b.name_en?.toLowerCase() || '';
        } else if (sortConfig.key === 'uk') {
          aValue = a.translations?.uk?.toLowerCase() || '';
          bValue = b.translations?.uk?.toLowerCase() || '';
        } else {
          aValue = a[sortConfig.key];
          bValue = b[sortConfig.key];
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [categories, sortConfig]);

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return <i className="bi bi-arrow-down-up text-muted ms-2 opacity-25 small"></i>;
    return sortConfig.direction === 'asc' 
      ? <i className="bi bi-sort-alpha-down text-primary ms-2"></i> 
      : <i className="bi bi-sort-alpha-up-alt text-primary ms-2"></i>;
  };

  return (
    <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 mb-4">
      
      {/* Шапка менеджера */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h4 className="mb-1 fw-bold text-dark">Менеджер категорій</h4>
          <span className="text-muted small">Всього категорій: {categories.length}</span>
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
            <i className="bi bi-plus-lg me-2"></i> Додати категорію
          </button>
        </div>
      </div>

      {/* Модалка (створіть її за аналогією з ProductModal) */}
      {isModalOpen && (
        <CategoryModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)} 
          onSave={handleSaveCategory} 
          initialData={currentCategory} 
        />
      )}

      {/* Таблиця */}
      <div className="table-responsive">
        {isLoading && categories.length === 0 ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : (
          <table className="table table-borderless align-middle mb-0 custom-table">
            <thead className="text-muted small border-bottom">
              <tr>
                <th 
                  style={{ width: '35%', paddingBottom: '1rem', cursor: 'pointer' }} 
                  onClick={() => requestSort('name')}
                  className="sortable-header"
                >
                  Назва (EN) {getSortIcon('name')}
                </th>
                <th 
                  style={{ width: '35%', paddingBottom: '1rem', cursor: 'pointer' }} 
                  onClick={() => requestSort('uk')}
                  className="sortable-header"
                >
                  Переклад (UK) {getSortIcon('uk')}
                </th>
                <th style={{ width: '15%', paddingBottom: '1rem' }}>Статус</th>
                <th style={{ width: '15%', paddingBottom: '1rem' }} className="text-end">Дії</th>
              </tr>
            </thead>
            <tbody>
              {sortedCategories.map(cat => (
                <tr key={cat._id} className="border-bottom">
                  <td>
                    <span className="fw-semibold text-dark">{cat.name_en}</span>
                  </td>
                  <td>
                    <span className="text-muted">{cat.translations?.uk || '—'}</span>
                  </td>
                  <td>
                    {cat.isActive ? (
                      <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 rounded-pill fw-normal">
                        <i className="bi bi-check-circle-fill me-1"></i> Активна
                      </span>
                    ) : (
                      <span className="badge bg-light text-secondary border px-2 py-1 rounded-pill fw-normal">
                        <i className="bi bi-slash-circle me-1"></i> Неактивна
                      </span>
                    )}
                  </td>
                  <td className="text-end">
                    <button 
                      className="btn btn-sm btn-light text-primary border-0 me-2 rounded-circle action-btn" 
                      onClick={() => openEditModal(cat)}
                    >
                      <i className="bi bi-pencil-square"></i>
                    </button>
                    <button 
                      className="btn btn-sm btn-light text-danger border-0 rounded-circle action-btn" 
                      onClick={() => handleDelete(cat._id)}
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
              {sortedCategories.length === 0 && (
                <tr>
                  <td colSpan="4" className="text-center py-5 text-muted">
                    <i className="bi bi-tags fs-1 d-block mb-2 opacity-50"></i>
                    Категорій поки немає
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
