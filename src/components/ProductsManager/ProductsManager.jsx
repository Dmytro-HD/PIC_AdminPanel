import { logger } from '../../utils/logger';
import { useState, useEffect, useMemo } from 'react';
import ProductModal from '../ProductModal/ProductModal';
import ProductNetworksModal from './ProductNetworksModal';
import { fetchApi } from '../../utils/api';
import { toast } from '../../context/ToastContext';
import './ProductsManager.css'; 

export default function ProductsManager({ user }) {
  const currentUser = user || JSON.parse(localStorage.getItem('userData') || '{}');
  const isCompanyRole = currentUser.role === 'company';
  const userCompany = currentUser.company || '';

  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('Всі');
  const [filterCompany, setFilterCompany] = useState('Всі');
  const [filterStatus, setFilterStatus] = useState('Всі');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null);

  // Стан для модалки прив'язки до ТТ
  const [isNetworksModalOpen, setIsNetworksModalOpen] = useState(false);
  const [networksModalProduct, setNetworksModalProduct] = useState(null);

  const openNetworksModal = (product) => {
    setNetworksModalProduct(product);
    setIsNetworksModalOpen(true);
  };

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetchApi('/products?includeInactive=true');
      if (!res.ok) throw new Error("Помилка завантаження");
      const data = await res.json();
      setProducts(data);
    } catch (err) {
      logger.error('operation.failed', { error: err, source: 'ProductsManager' });

      toast.error("Помилка завантаження товарів");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const openAddModal = () => { setCurrentProduct(null); setIsModalOpen(true); };
  const openEditModal = (product) => { setCurrentProduct(product); setIsModalOpen(true); };

  const handleSaveProduct = async (id, productData) => {
    try {
      if (isCompanyRole) {
        productData.company = userCompany;
      }
      const method = id ? 'PUT' : 'POST';
      const endpoint = id ? `/products/${id}` : `/products`;
      const res = await fetchApi(endpoint, {
        method: method,
        body: JSON.stringify(productData)
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        let msg = errData.message || "Помилка збереження";
        if (msg.includes("E11000") && msg.includes("barcode")) {
          msg = "Товар з таким штрих-кодом вже існує в системі!";
        }
        throw new Error(msg);
      }
      setIsModalOpen(false);
      toast.success(id ? "Зміни збережено" : "Товар успішно додано");
      fetchData();
    } catch (err) { 
      logger.error('operation.failed', { error: err, source: 'ProductsManager' });
      toast.error(err.message); 
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Дійсно видалити цей товар?")) return;
    try {
      const res = await fetchApi(`/products/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Помилка видалення");
      }
      toast.success("Товар видалено");
      fetchData();
    } catch (err) { logger.error('operation.failed', { error: err, source: 'ProductsManager' }); toast.error(err.message); }
  };

  const toggleProductStatus = async (product) => {
    try {
      const newStatus = product.isActive === false ? true : false;
      const res = await fetchApi(`/products/${product._id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: newStatus })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Помилка зміни статусу");
      }
      toast.success(newStatus ? "Товар активовано" : "Товар деактивовано");
      fetchData();
    } catch (err) { logger.error('operation.failed', { error: err, source: 'ProductsManager' }); toast.error(err.message); }
  };

  // Хелпер для назви категорії
  const getCategoryName = (p) => {
    if (p.category && typeof p.category === 'object') {
      return p.category.translations?.uk || p.category.name_en || 'Не визначено';
    }
    if (typeof p.category === 'string') return `ID: ${p.category.substring(0, 6)}...`;
    return 'Не визначено';
  };

  // Отримання унікальних категорій для фільтра
  const uniqueCategories = useMemo(() => {
    const relevantProducts = isCompanyRole 
      ? products.filter(p => p.company && p.company.trim().toLowerCase() === userCompany.trim().toLowerCase())
      : products;
    return ['Всі', ...new Set(relevantProducts.map(getCategoryName).filter(Boolean))];
  }, [products, isCompanyRole, userCompany]);

  // Отримання унікальних компаній для фільтра (для Admin)
  const uniqueCompanies = useMemo(() => {
    return ['Всі', ...new Set(products.map(p => p.company).filter(Boolean))];
  }, [products]);

  // Обробник кліку по заголовку для сортування
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Фільтрація та сортування даних
  const processedProducts = useMemo(() => {
    let result = [...products];

    // 0. Фільтрація за компанією для ролі Company
    if (isCompanyRole && userCompany) {
      result = result.filter(p => p.company && p.company.trim().toLowerCase() === userCompany.trim().toLowerCase());
    } else if (filterCompany !== 'Всі') {
      result = result.filter(p => p.company && p.company.trim().toLowerCase() === filterCompany.trim().toLowerCase());
    }

    // 1. Пошук
    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(p => 
        (p.name_en && p.name_en.toLowerCase().includes(lowerQuery)) ||
        (p.translations?.uk && p.translations.uk.toLowerCase().includes(lowerQuery)) ||
        (p.barcode && p.barcode.includes(searchQuery)) ||
        (p.articles?.default && p.articles.default.toLowerCase().includes(lowerQuery)) ||
        (p.company && p.company.toLowerCase().includes(lowerQuery))
      );
    }

    // 2. Фільтрація за категорією
    if (filterCategory !== 'Всі') {
      result = result.filter(p => getCategoryName(p) === filterCategory);
    }

    // 3. Фільтрація за статусом
    if (filterStatus === 'Активні') {
      result = result.filter(p => p.isActive !== false);
    } else if (filterStatus === 'Неактивні') {
      result = result.filter(p => p.isActive === false);
    }

    // 4. Сортування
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
  }, [products, searchQuery, filterCategory, filterCompany, filterStatus, sortConfig, isCompanyRole, userCompany]);

  // Хелпер для іконки сортування
  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return <i className="bi bi-arrow-down-up text-muted ms-2 opacity-25"></i>;
    return sortConfig.direction === 'asc' 
      ? <i className="bi bi-sort-alpha-down text-primary ms-2"></i> 
      : <i className="bi bi-sort-alpha-up-alt text-primary ms-2"></i>;
  };

  return (
    <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 mb-4">
      
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <h4 className="mb-1 fw-bold text-dark">База товарів</h4>
            {isCompanyRole && (
              <span className="badge bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25 rounded-pill px-3 py-2">
                <i className="bi bi-building me-1"></i> {userCompany}
              </span>
            )}
          </div>
          <span className="text-muted small">
            {isCompanyRole ? `Товари фірми "${userCompany}": ${processedProducts.length}` : `Всього товарів: ${products.length} ${searchQuery || filterCategory !== 'Всі' || filterCompany !== 'Всі' || filterStatus !== 'Всі' ? `(відфільтровано: ${processedProducts.length})` : ''}`}
          </span>
        </div>
        
        <div className="d-flex align-items-center flex-wrap gap-2">
          
          {/* Пошук */}
          <div className="input-group" style={{ width: '200px' }}>
            <span className="input-group-text bg-white border text-muted">
              <i className="bi bi-search"></i>
            </span>
            <input 
              type="text" 
              className="form-control border-start-0 shadow-none px-0" 
              placeholder="Пошук..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Фільтр компаній (для Admin) */}
          {!isCompanyRole && (
            <div className="input-group" style={{ width: 'auto' }}>
              <span className="input-group-text bg-white border text-muted">
                <i className="bi bi-building"></i>
              </span>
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

          {/* Фільтр категорій */}
          <div className="input-group" style={{ width: 'auto' }}>
            <span className="input-group-text bg-white border text-muted">
              <i className="bi bi-funnel"></i>
            </span>
            <select 
              className="form-select border shadow-none" 
              value={filterCategory} 
              onChange={(e) => setFilterCategory(e.target.value)}
              style={{ minWidth: '140px', cursor: 'pointer' }}
            >
              {uniqueCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>

          {/* Фільтр статусу */}
          <select 
            className="form-select border shadow-none" 
            value={filterStatus} 
            onChange={(e) => setFilterStatus(e.target.value)}
            style={{ width: '130px', cursor: 'pointer' }}
          >
            <option value="Всі">Всі статуси</option>
            <option value="Активні">Активні</option>
            <option value="Неактивні">Неактивні</option>
          </select>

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
            <i className="bi bi-plus-lg me-2"></i> Додати товар
          </button>
        </div>
      </div>

      <ProductModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSaveProduct} 
        initialData={currentProduct} 
        user={currentUser}
      />

      <div className="table-responsive">
        {isLoading && products.length === 0 ? (
          <div className="text-center py-5">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : (
          <table className="table table-borderless align-middle mb-0 custom-table">
            <thead className="text-muted small border-bottom">
              <tr>
                <th style={{ width: '8%', paddingBottom: '1rem' }}>Фото</th>
                
                <th 
                  style={{ width: '32%', paddingBottom: '1rem', cursor: 'pointer' }} 
                  onClick={() => requestSort('name')}
                  className="sortable-header"
                >
                  Товар {getSortIcon('name')}
                </th>
                
                <th 
                  style={{ width: '22%', paddingBottom: '1rem', cursor: 'pointer' }} 
                  onClick={() => requestSort('article')}
                  className="sortable-header"
                >
                  Артикул / Код {getSortIcon('article')}
                </th>
                
                <th 
                  style={{ width: '18%', paddingBottom: '1rem', cursor: 'pointer' }} 
                  onClick={() => requestSort('category')}
                  className="sortable-header"
                >
                  Категорія {getSortIcon('category')}
                </th>

                <th style={{ width: '10%', paddingBottom: '1rem' }} className="text-center">
                  Статус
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
                      {p.volume !== undefined && p.volume !== null && <span>Об'єм: {p.volume}л</span>}
                    </div>
                  </td>
                  <td>
                    <span className="badge bg-light text-secondary border px-2 py-1 fw-normal rounded-pill">
                      {getCategoryName(p)}
                    </span>
                  </td>
                  <td className="text-center">
                    <button 
                      type="button" 
                      className={`btn btn-sm border px-2 py-1 rounded-pill fw-normal small ${p.isActive !== false ? 'btn-light text-success border-success border-opacity-25' : 'btn-light text-secondary border-secondary border-opacity-25'}`}
                      onClick={() => toggleProductStatus(p)}
                      title="Натисніть для зміни статусу"
                    >
                      {p.isActive !== false ? (
                        <><i className="bi bi-check-circle-fill me-1 text-success"></i>Активний</>
                      ) : (
                        <><i className="bi bi-pause-circle-fill me-1 text-secondary"></i>Неактивний</>
                      )}
                    </button>
                  </td>
                  <td className="text-end">
                    <button 
                      type="button"
                      className="btn btn-sm btn-light text-success border-0 me-2 rounded-circle action-btn" 
                      onClick={() => openNetworksModal(p)}
                      title="Прив'язати товар до точок продажу (ТТ)"
                    >
                      <i className="bi bi-shop"></i>
                    </button>
                    <button 
                      type="button"
                      className="btn btn-sm btn-light text-primary border-0 me-2 rounded-circle action-btn" 
                      onClick={() => openEditModal(p)}
                      title="Редагувати"
                    >
                      <i className="bi bi-pencil-square"></i>
                    </button>
                    <button 
                      type="button"
                      className="btn btn-sm btn-light text-danger border-0 rounded-circle action-btn" 
                      onClick={() => handleDelete(p._id)}
                      title="Видалити"
                    >
                      <i className="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              ))}
              {processedProducts.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center py-5 text-muted">
                    <i className="bi bi-inbox fs-1 d-block mb-2 opacity-50"></i>
                    Нічого не знайдено
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {isNetworksModalOpen && (
        <ProductNetworksModal
          isOpen={isNetworksModalOpen}
          onClose={() => setIsNetworksModalOpen(false)}
          product={networksModalProduct}
        />
      )}
    </div>
  );
}
