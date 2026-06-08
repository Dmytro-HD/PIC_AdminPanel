import { useState, useEffect, useMemo } from 'react';
import ProductModal from '../ProductModal/ProductModal';
import { fetchApi } from '../../utils/api';
import './ProductsManager.css'; // Додамо трохи стилів для сортування

export default function ProductsManager() {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Стани для фільтрації та сортування
  const [filterCategory, setFilterCategory] = useState('Всі');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  // Стани для модального вікна
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApi('/products');
      if (!res.ok) throw new Error("Помилка завантаження");
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      console.error(err);
      alert("Помилка завантаження товарів");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Обробники модального вікна
  const openAddModal = () => { setCurrentProduct(null); setIsModalOpen(true); };
  const openEditModal = (product) => { setCurrentProduct(product); setIsModalOpen(true); };

  const handleSaveProduct = async (id, productData) => {
    try {
      const method = id ? 'PUT' : 'POST';
      const endpoint = id ? `/products/${id}` : `/products`;
      const res = await fetchApi(endpoint, {
        method: method,
        body: JSON.stringify(productData)
      });
      if (!res.ok) throw new Error("Помилка збереження");
      setIsModalOpen(false);
      fetchData();
    } catch (err) { alert(err.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Дійсно видалити цей товар?")) return;
    try {
      await fetchApi(`/products/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (err) { alert("Помилка видалення"); }
  };

  // Хелпер для назви категорії
  const getCategoryName = (p) => {
    // Якщо бекенд робить .populate('category')
    if (p.category && typeof p.category === 'object') {
      return p.category.translations?.uk || p.category.name_en || 'Не визначено';
    }
    // Якщо бекенд не робить populate, p.category - це просто рядок ID
    if (typeof p.category === 'string') return `ID: ${p.category.substring(0, 6)}...`;
    return 'Не визначено';
  };

  // Отримання унікальних категорій для фільтра
  const uniqueCategories = useMemo(() => {
    return ['Всі', ...new Set(products.map(getCategoryName).filter(Boolean))];
  }, [products]);

  // Обробник кліку по заголовку для сортування
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Фільтрація та сортування даних (виконується автоматично при зміні станів)
  const processedProducts = useMemo(() => {
    let result = [...products];

    // 1. Фільтрація
    if (filterCategory !== 'Всі') {
      result = result.filter(p => getCategoryName(p) === filterCategory);
    }

    // 2. Сортування
    if (sortConfig.key) {
      result.sort((a, b) => {
        let aValue = '';
        let bValue = '';

        switch (sortConfig.key) {
          case 'name':
            aValue = a.name_en?.toLowerCase() || '';
            bValue = b.name_en?.toLowerCase() || '';
            break;
          case 'article':
            aValue = a.articles?.default?.toLowerCase() || '';
            bValue = b.articles?.default?.toLowerCase() || '';
            break;
          case 'category':
            aValue = getCategoryName(a).toLowerCase();
            bValue = getCategoryName(b).toLowerCase();
            break;
          default:
            break;
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [products, filterCategory, sortConfig]);

  // Хелпер для іконки сортування
  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return <i className="bi bi-arrow-down-up text-muted ms-2 opacity-25"></i>;
    return sortConfig.direction === 'asc' 
      ? <i className="bi bi-sort-alpha-down text-primary ms-2"></i> 
      : <i className="bi bi-sort-alpha-up-alt text-primary ms-2"></i>;
  };

  return (
    <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 mb-4">
      
      {/* Верхня панель (уніфікована) */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h4 className="mb-1 fw-bold text-dark">База товарів</h4>
          <span className="text-muted small">Всього товарів: {products.length}</span>
        </div>
        
        {/* Панель інструментів (align-items-center не дасть кнопці розтягнутись) */}
        <div className="d-flex align-items-center gap-3">
          
          <div className="input-group" style={{ width: 'auto' }}>
            <span className="input-group-text bg-white border text-muted">
              <i className="bi bi-funnel"></i>
            </span>
            <select 
              className="form-select border shadow-none" 
              value={filterCategory} 
              onChange={(e) => setFilterCategory(e.target.value)}
              style={{ minWidth: '160px', cursor: 'pointer' }}
            >
              {uniqueCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>

          <button 
            className="btn btn-outline-secondary d-flex align-items-center justify-content-center px-3" 
            onClick={fetchData} 
            title="Оновити"
            style={{ height: '38px' }} // Фіксуємо висоту, як у select
          >
            <i className="bi bi-arrow-clockwise"></i>
          </button>
          
          <button 
            className="btn btn-primary d-flex align-items-center px-4" 
            onClick={openAddModal}
            style={{ height: '38px' }} // Фіксуємо висоту
          >
            <i className="bi bi-plus-lg me-2"></i> Додати товар
          </button>
        </div>
      </div>

      <ProductModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSaveProduct} 
        initialData={currentProduct} 
      />

      {/* Таблиця */}
      <div className="table-responsive">
        {isLoading && products.length === 0 ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : (
          <table className="table table-borderless align-middle mb-0 custom-table">
            <thead className="text-muted small border-bottom">
              <tr>
                <th style={{ width: '10%', paddingBottom: '1rem' }}>Фото</th>
                
                {/* Сортувальні заголовки */}
                <th 
                  style={{ width: '35%', paddingBottom: '1rem', cursor: 'pointer' }} 
                  onClick={() => requestSort('name')}
                  className="sortable-header"
                >
                  Товар {getSortIcon('name')}
                </th>
                
                <th 
                  style={{ width: '25%', paddingBottom: '1rem', cursor: 'pointer' }} 
                  onClick={() => requestSort('article')}
                  className="sortable-header"
                >
                  Артикул / Код {getSortIcon('article')}
                </th>
                
                <th 
                  style={{ width: '20%', paddingBottom: '1rem', cursor: 'pointer' }} 
                  onClick={() => requestSort('category')}
                  className="sortable-header"
                >
                  Категорія {getSortIcon('category')}
                </th>
                
                <th style={{ width: '10%', paddingBottom: '1rem' }} className="text-end">Дії</th>
              </tr>
            </thead>
            <tbody>
              {processedProducts.map(p => (
                <tr key={p._id} className="border-bottom">
                  <td>
                    <div className="bg-light rounded p-1 d-inline-flex align-items-center justify-content-center" style={{ width: '48px', height: '48px' }}>
                      {p.image ? (
                        <img src={p.image} alt="product" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                      ) : (
                        <i className="bi bi-image text-muted opacity-50"></i>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="d-flex flex-column">
                      <span className="fw-semibold text-dark">{p.name_en}</span>
                      <span className="text-muted small">{p.translations?.uk || p.company}</span>
                    </div>
                  </td>
                  <td>
                    <div className="d-flex flex-column text-muted small">
                      <span>Арт: <strong className="text-dark">{p.articles?.default || '-'}</strong></span>
                      <span>Код: {p.barcode || '-'}</span>
                    </div>
                  </td>
                  <td>
                    <span className="badge bg-light text-secondary border px-2 py-1 fw-normal rounded-pill">
                      {getCategoryName(p)}
                    </span>
                  </td>
                  <td className="text-end">
                    <button 
                      className="btn btn-sm btn-light text-primary border-0 me-2 rounded-circle action-btn" 
                      onClick={() => openEditModal(p)}
                    >
                      <i className="bi bi-pencil-square"></i>
                    </button>
                    <button 
                      className="btn btn-sm btn-light text-danger border-0 rounded-circle action-btn" 
                      onClick={() => handleDelete(p._id)}
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
              {processedProducts.length === 0 && (
                <tr>
                  <td colSpan="5" className="text-center py-5 text-muted">
                    <i className="bi bi-inbox fs-1 d-block mb-2 opacity-50"></i>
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