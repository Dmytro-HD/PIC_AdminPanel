import { logger } from '../../utils/logger';
import { useState, useEffect, useMemo } from 'react';
import { fetchApi } from '../../utils/api';
import { toast } from '../../context/ToastContext';
import CopyNetworkProductsModal from './CopyNetworkProductsModal';
import AssortmentMatrices from './AssortmentMatrices';

export default function NetworkProductsManager({ user }) {
  const currentUser = user || JSON.parse(localStorage.getItem('userData') || '{}');
  const isCompanyRole = currentUser.role === 'company';
  const userCompany = currentUser.company || '';

  const [links, setLinks] = useState([]);
  const [products, setProducts] = useState([]);
  const [networks, setNetworks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Обрана мережа
  const [selectedNetwork, setSelectedNetwork] = useState('');
  
  // Фільтри та сортування
  const [filterCategory, setFilterCategory] = useState('Всі');
  const [filterCompany, setFilterCompany] = useState('Всі');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('name'); // 'name' | 'linked_first' | 'unlinked_first'

  // Стан для блокування кнопок при "швидкому кліканні" та масовому додаванні
  const [loadingIds, setLoadingIds] = useState([]);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
  const [matrixBusy, setMatrixBusy] = useState(false);
  const expectedMatrixId = networks.find(network => network._id === selectedNetwork)?.activeMatrixId || null;

  const fetchAll = async () => {
    setIsLoading(true);
    try {
      const [linksRes, prodsRes, netsRes] = await Promise.all([
        fetchApi('/network-products'), 
        fetchApi('/products?includeInactive=true'),
        fetchApi('/networks')
      ]);
      if (![linksRes, prodsRes, netsRes].every(res => res.ok)) throw new Error('Помилка завантаження асортименту');
      setLinks(await linksRes.json());
      setProducts(await prodsRes.json());
      setNetworks(await netsRes.json());
    } catch (err) { logger.error('operation.failed', { error: err, source: 'NetworkProductsManager' }); toast.error("Помилка завантаження даних"); }
    finally { setIsLoading(false); }
  };

  const fetchLinksOnly = async () => {
    try {
      const res = await fetchApi('/network-products');
      if (!res.ok) throw new Error('Помилка оновлення асортименту');
      setLinks(await res.json());
    } catch (err) {  logger.error('operation.failed', { error: err, source: 'NetworkProductsManager' }); }
  };

  useEffect(() => { fetchAll(); }, []);

  // Товари, актуальні для ролі користувача
  const relevantProducts = useMemo(() => {
    if (isCompanyRole && userCompany) {
      return products.filter(p => p.company && p.company.trim().toLowerCase() === userCompany.trim().toLowerCase());
    }
    return products;
  }, [products, isCompanyRole, userCompany]);

  // Отримання унікальних компаній для фільтра (для Admin)
  const uniqueCompanies = useMemo(() => {
    return ['Всі', ...new Set(relevantProducts.map(p => p.company).filter(Boolean))];
  }, [relevantProducts]);

  // Хелпер для назви категорії
  const getCategoryName = (p) => {
    if (p.category && typeof p.category === 'object') {
      return p.category.translations?.uk || p.category.name_en || 'Не визначено';
    }
    if (typeof p.category === 'string') return `ID: ${p.category.substring(0, 6)}...`;
    return 'Не визначено';
  };

  // ОДИНАРНЕ ДОДАВАННЯ / ВИДАЛЕННЯ
  const toggleProductInNetwork = async (productId, isLinked, linkId) => {
    if (!selectedNetwork || matrixBusy || isBulkProcessing || loadingIds.includes(productId)) return;

    setLoadingIds(prev => [...prev, productId]);

    // Оптимістичне оновлення для миттєвого відгуку без смикання
    if (isLinked) {
      setLinks(prev => prev.filter(l => l._id !== linkId));
    } else {
      const tempId = 'temp_' + Date.now();
      setLinks(prev => [...prev, { _id: tempId, networkId: selectedNetwork, productId }]);
    }

    try {
      if (isLinked) {
        const res = await fetchApi(`/network-products/${linkId}`, { method: 'DELETE' });
        if (!res.ok) throw new Error((await res.json()).message || 'Не вдалося відкріпити товар');
        toast.success("Товар відкріплено");
      } else {
        const res = await fetchApi('/network-products', {
          method: 'POST',
          body: JSON.stringify({ networkId: selectedNetwork, productId, expectedMatrixId })
        });
        if (!res.ok) throw new Error((await res.json()).message || 'Не вдалося додати товар');
        toast.success("Товар додано до мережі");
      }
      await fetchLinksOnly();
    } catch (err) { 
      logger.error('operation.failed', { error: err, source: 'NetworkProductsManager' });
      toast.error("Помилка синхронізації з сервером"); 
      await fetchLinksOnly();
    } finally {
      setLoadingIds(prev => prev.filter(id => id !== productId));
    }
  };

  const uniqueCategories = useMemo(() => {
    return ['Всі', ...new Set(relevantProducts.map(getCategoryName).filter(Boolean))];
  }, [relevantProducts]);

  const processedProducts = useMemo(() => {
    let result = [...relevantProducts];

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

    // Фільтр за компанією (для Admin)
    if (!isCompanyRole && filterCompany !== 'Всі') {
      result = result.filter(p => p.company && p.company.trim().toLowerCase() === filterCompany.trim().toLowerCase());
    }

    // Фільтр за категорією
    if (filterCategory !== 'Всі') {
      result = result.filter(p => getCategoryName(p) === filterCategory);
    }

    const linkedProductIds = new Set(links
      .filter(l => l.networkId === selectedNetwork)
      .map(l => typeof l.productId === 'object' ? l.productId._id : l.productId)
    );

    if (sortBy === 'linked_first') {
      result.sort((a, b) => {
        const isALinked = linkedProductIds.has(a._id);
        const isBLinked = linkedProductIds.has(b._id);
        if (isALinked && !isBLinked) return -1;
        if (!isALinked && isBLinked) return 1;
        return (a.name_en || '').localeCompare(b.name_en || '');
      });
    } else if (sortBy === 'unlinked_first') {
      result.sort((a, b) => {
        const isALinked = linkedProductIds.has(a._id);
        const isBLinked = linkedProductIds.has(b._id);
        if (!isALinked && isBLinked) return -1;
        if (isALinked && !isBLinked) return 1;
        return (a.name_en || '').localeCompare(b.name_en || '');
      });
    } else {
      // За замовчуванням: 'name' — СТАБІЛЬНЕ сортування за назвою, що не прокручує список!
      result.sort((a, b) => (a.name_en || '').localeCompare(b.name_en || ''));
    }

    return result;
  }, [relevantProducts, links, filterCategory, selectedNetwork, searchQuery, sortBy, isCompanyRole, filterCompany]);

  // МАСОВЕ ДОДАВАННЯ
  const handleAddAllFiltered = async () => {
    if (!selectedNetwork || isBulkProcessing || matrixBusy || loadingIds.length) return;

    const unlinkedProducts = processedProducts.filter(p => {
      return !links.find(l => l.networkId === selectedNetwork && (typeof l.productId === 'object' ? l.productId._id : l.productId) === p._id);
    });

    if (unlinkedProducts.length === 0) {
      return toast.info("Всі показані в таблиці товари вже додані до цієї мережі!");
    }

    if (!window.confirm(`Додати ${unlinkedProducts.length} товарів до обраної мережі?`)) return;

    setIsBulkProcessing(true);
    try {
      const results = await Promise.allSettled(unlinkedProducts.map(async p => {
        const res = await fetchApi('/network-products', {
          method: 'POST', body: JSON.stringify({ networkId: selectedNetwork, productId: p._id, expectedMatrixId })
        });
        if (!res.ok) throw new Error((await res.json()).message || 'Не вдалося додати товар');
      }));
      await fetchLinksOnly();
      if (results.some(result => result.status === 'rejected')) throw new Error('Частину товарів не додано. Перевірте список і повторіть.');
      toast.success(`Успішно додано ${unlinkedProducts.length} товарів`);
      await fetchLinksOnly();
    } catch (err) {
      logger.error('operation.failed', { error: err, source: 'NetworkProductsManager' });
      toast.error("Виникла помилка під час масового додавання");
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const activeNetworkLinks = links.filter(l => l.networkId === selectedNetwork);

  if (isLoading && products.length === 0) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );
  }

  return (
    <div className="dashboard-card border-0 shadow-sm bg-white rounded-4 p-4 mb-4">
      
      {/* Шапка */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="mb-1 fw-bold text-dark">Асортимент точок продажу</h4>
          <span className="text-muted small">Управління наявністю товарів у мережах</span>
        </div>
        <button 
          className="btn btn-outline-secondary d-flex align-items-center px-3" 
          onClick={fetchAll} 
          disabled={matrixBusy || isCopyModalOpen || isBulkProcessing || loadingIds.length > 0}
          style={{ height: '38px' }}
        >
          <i className="bi bi-arrow-clockwise me-2"></i> Оновити базу
        </button>
      </div>
      
      {/* КАРТКА ВИБОРУ МЕРЕЖІ */}
      <div className="bg-light rounded-4 p-4 mb-4 border">
        <label className="form-label fw-bold text-dark mb-2">Оберіть точку для налаштування асортименту:</label>
        <select 
          className="form-select border shadow-none"
          value={selectedNetwork} 
          disabled={matrixBusy || isCopyModalOpen || isBulkProcessing || loadingIds.length > 0}
          onChange={e => {
            setSelectedNetwork(e.target.value);
            setSearchQuery('');
          }}
          style={{ cursor: 'pointer' }}
        >
          <option value="" disabled>-- Натисніть, щоб обрати мережу --</option>
          {networks.map(n => (
            <option key={n._id} value={n._id}>{n.name} ({n.address || 'Без адреси'})</option>
          ))}
        </select>

        {selectedNetwork && (
          <div className="text-muted small mt-2">
            Всього товарів на цій точці: <strong className="text-primary">{activeNetworkLinks.length}</strong> із <strong>{products.length}</strong> можливих
          </div>
        )}
      </div>

      {selectedNetwork && <AssortmentMatrices key={selectedNetwork}
        network={networks.find(network => network._id === selectedNetwork)}
        disabled={isCopyModalOpen || isBulkProcessing || loadingIds.length > 0}
        onBusyChange={setMatrixBusy} onChanged={fetchAll} />}

      {!selectedNetwork ? (
        <div className="text-center py-5 text-muted">
          <i className="bi bi-shop fs-1 d-block mb-3 opacity-25"></i>
          <p>Спочатку оберіть мережу зверху, щоб побачити та налаштувати її товари.</p>
        </div>
      ) : (
        <>
          {/* ПАНЕЛЬ ІНСТРУМЕНТІВ (Фільтри, як у ProductsManager) */}
          <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-3">
            <h5 className="mb-0 fw-semibold text-dark">Список товарів</h5>
            
            <div className="d-flex align-items-center flex-wrap gap-2">
              
              {/* Пошук */}
              <div className="input-group" style={{ width: '220px' }}>
                <span className="input-group-text bg-white border text-muted">
                  <i className="bi bi-search"></i>
                </span>
                <input 
                  type="text" 
                  className="form-control border-start-0 shadow-none px-0" 
                  placeholder="Пошук (назва, код)..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Сортування */}
              <div className="input-group" style={{ width: 'auto' }}>
                <span className="input-group-text bg-white border text-muted">
                  <i className="bi bi-sort-down"></i>
                </span>
                <select 
                  className="form-select border shadow-none" 
                  value={sortBy} 
                  onChange={(e) => setSortBy(e.target.value)}
                  style={{ minWidth: '160px', cursor: 'pointer' }}
                  title="Сортування списку"
                >
                  <option value="name">За назвою (A-Z)</option>
                  <option value="linked_first">Спочатку в асортименті</option>
                  <option value="unlinked_first">Спочатку відсутні</option>
                </select>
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
                  style={{ minWidth: '150px', cursor: 'pointer' }}
                >
                  {uniqueCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>

              {/* Скопіювати з іншої ТТ */}
              <button 
                type="button"
                className="btn btn-outline-primary d-flex align-items-center px-3" 
                onClick={() => setIsCopyModalOpen(true)}
                disabled={matrixBusy || loadingIds.length > 0 || isBulkProcessing || !selectedNetwork}
                style={{ height: '38px' }}
                title="Скопіювати увесь асортимент з іншої торгової точки"
              >
                <i className="bi bi-copy me-2"></i> Скопіювати з іншої ТТ
              </button>

              {/* Масове додавання */}
              <button 
                type="button"
                className="btn btn-primary d-flex align-items-center px-3" 
                onClick={handleAddAllFiltered}
                disabled={matrixBusy || loadingIds.length > 0 || isBulkProcessing || processedProducts.length === 0}
                style={{ height: '38px' }}
              >
                {isBulkProcessing ? (
                  <><span className="spinner-border spinner-border-sm me-2" role="status"></span> Додаємо...</>
                ) : (
                  <><i className="bi bi-collection-fill me-2"></i> Додати всі показані</>
                )}
              </button>
            </div>
          </div>

          <CopyNetworkProductsModal 
            isOpen={isCopyModalOpen}
            onClose={() => setIsCopyModalOpen(false)}
            networks={networks}
            targetNetworkId={selectedNetwork}
            links={links}
            onSuccess={fetchLinksOnly}
          />

          {/* ТАБЛИЦЯ ТОВАРІВ */}
          <div className="table-responsive">
            <table className="table table-borderless align-middle mb-0 custom-table">
              <thead className="text-muted small border-bottom">
                <tr>
                  <th style={{ width: '8%', paddingBottom: '1rem' }} className="text-center">Фото</th>
                  <th style={{ width: '35%', paddingBottom: '1rem' }}>Товар</th>
                  <th style={{ width: '25%', paddingBottom: '1rem' }}>Код / Категорія</th>
                  <th style={{ width: '15%', paddingBottom: '1rem' }} className="text-center">Статус</th>
                  <th style={{ width: '17%', paddingBottom: '1rem' }} className="text-end">Дія</th>
                </tr>
              </thead>
              <tbody>
                {processedProducts.map(p => {
                  const existingLink = links.find(l => 
                    l.networkId === selectedNetwork && 
                    (typeof l.productId === 'object' ? l.productId._id : l.productId) === p._id
                  );
                  const isLinked = !!existingLink;
                  const isBtnLoading = loadingIds.includes(p._id);

                  return (
                    // Легкий зелений фон для доданих товарів
                    <tr key={p._id} className={`border-bottom ${isLinked ? 'bg-success-subtle bg-opacity-25' : ''}`}>
                      <td className="text-center">
                        <div className="bg-white rounded p-1 d-inline-flex align-items-center justify-content-center border" style={{ width: '40px', height: '40px' }}>
                          {p.image ? (
                            <img src={p.image} alt="product" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                          ) : (
                            <i className="bi bi-image text-muted opacity-50"></i>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="d-flex flex-column">
                          <span className="fw-semibold text-dark">
                            {p.name_en} {p.isActive === false && <span className="badge bg-secondary ms-1 fw-normal text-white" style={{ fontSize: '0.7rem' }}>Неактивний</span>}
                          </span>
                          <span className="text-muted small">{p.translations?.uk || p.company}</span>
                        </div>
                      </td>
                      <td>
                        <div className="d-flex flex-column text-muted small">
                          <span>Код: <strong className="text-dark">{p.barcode || p.articles?.default || '-'}</strong></span>
                          <span>{getCategoryName(p)}</span>
                        </div>
                      </td>
                      <td className="text-center">
                        {isLinked ? (
                          <span className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 px-2 py-1 rounded-pill fw-normal small">
                            <i className="bi bi-check2-circle me-1"></i>В асортименті
                          </span>
                        ) : (
                          <span className="badge bg-light text-secondary border px-2 py-1 rounded-pill fw-normal small">
                            Відсутній
                          </span>
                        )}
                      </td>
                      <td className="text-end">
                        <button 
                          type="button"
                          className={`btn btn-sm rounded-pill px-3 fw-medium ${isLinked ? 'btn-outline-danger' : 'btn-outline-primary'}`}
                          onClick={() => toggleProductInNetwork(p._id, isLinked, existingLink?._id)}
                          disabled={matrixBusy || isCopyModalOpen || isBtnLoading || isBulkProcessing}
                          style={{ minWidth: '110px' }}
                        >
                          {isBtnLoading ? (
                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                          ) : isLinked ? (
                            'Відкріпити'
                          ) : (
                            'Додати'
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {processedProducts.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center py-5 text-muted">
                      <i className="bi bi-search fs-1 d-block mb-2 opacity-25"></i>
                      За вашим запитом нічого не знайдено
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
