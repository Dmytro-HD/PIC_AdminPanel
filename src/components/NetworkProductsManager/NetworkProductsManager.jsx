import { useState, useEffect, useMemo } from 'react';

export default function NetworkProductsManager({ apiUrl }) {
  const [links, setLinks] = useState([]);
  const [products, setProducts] = useState([]);
  const [networks, setNetworks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Обрана мережа
  const [selectedNetwork, setSelectedNetwork] = useState('');
  
  // Фільтри
  const [filterCategory, setFilterCategory] = useState('Всі');
  const [searchQuery, setSearchQuery] = useState('');

  // Стан для блокування кнопок при "швидкому кліканні"
  const [loadingIds, setLoadingIds] = useState([]);
  // Стан для масового додавання
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);

  const fetchAll = async () => {
    setIsLoading(true);
    try {
      const [linksRes, prodsRes, netsRes] = await Promise.all([
        fetch(`${apiUrl}/network-products-all`),
        fetch(`${apiUrl}/products`),
        fetch(`${apiUrl}/networks`)
      ]);
      setLinks(await linksRes.json());
      setProducts(await prodsRes.json());
      setNetworks(await netsRes.json());
    } catch (err) { alert("Помилка завантаження даних"); }
    setIsLoading(false);
  };

  const fetchLinksOnly = async () => {
    try {
      const res = await fetch(`${apiUrl}/network-products-all`);
      setLinks(await res.json());
    } catch (err) { console.error("Помилка оновлення зв'язків"); }
  };

  useEffect(() => { fetchAll(); }, []);

  // ОДИНАРНЕ ДОДАВАННЯ / ВИДАЛЕННЯ (з блокуванням кнопки)
  const toggleProductInNetwork = async (productId, isLinked, linkId) => {
    if (!selectedNetwork || loadingIds.includes(productId)) return;

    setLoadingIds(prev => [...prev, productId]);

    try {
      if (isLinked) {
        await fetch(`${apiUrl}/network-products/${linkId}`, { method: 'DELETE' });
      } else {
        await fetch(`${apiUrl}/network-products`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ networkId: selectedNetwork, productId: productId })
        });
      }
      await fetchLinksOnly();
    } catch (err) { 
      alert("Помилка синхронізації з сервером"); 
    } finally {
      setLoadingIds(prev => prev.filter(id => id !== productId));
    }
  };

  const uniqueCategories = ['Всі', ...new Set(products.map(p => p.Category || 'Не визначено').filter(Boolean))];

  // РОЗУМНА ФІЛЬТРАЦІЯ, ПОШУК ТА СОРТУВАННЯ
  const processedProducts = useMemo(() => {
    let result = products;

    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(p => 
        (p.Name && p.Name.toLowerCase().includes(lowerQuery)) ||
        (p.NameUkr && p.NameUkr.toLowerCase().includes(lowerQuery)) ||
        (p.Barcode && p.Barcode.includes(searchQuery)) ||
        (p.Article && p.Article.toLowerCase().includes(lowerQuery))
      );
    }

    if (filterCategory !== 'Всі') {
      result = result.filter(p => (p.Category || 'Не визначено') === filterCategory);
    }

    if (selectedNetwork) {
      const linkedProductIds = new Set(links.filter(l => l.networkId === selectedNetwork).map(l => l.productId));
      result = [...result].sort((a, b) => {
        const isALinked = linkedProductIds.has(a._id);
        const isBLinked = linkedProductIds.has(b._id);
        if (isALinked && !isBLinked) return -1;
        if (!isALinked && isBLinked) return 1;
        return 0;
      });
    }

    return result;
  }, [products, links, filterCategory, selectedNetwork, searchQuery]);

  // МАСОВЕ ДОДАВАННЯ
  const handleAddAllFiltered = async () => {
    if (!selectedNetwork || isBulkProcessing) return;

    const unlinkedProducts = processedProducts.filter(p => {
      return !links.find(l => l.networkId === selectedNetwork && l.productId === p._id);
    });

    if (unlinkedProducts.length === 0) {
      return alert("Всі показані в таблиці товари вже додані до цієї мережі!");
    }

    if (!window.confirm(`Додати ${unlinkedProducts.length} товарів до обраної мережі?`)) return;

    setIsBulkProcessing(true);
    try {
      await Promise.all(unlinkedProducts.map(p => 
        fetch(`${apiUrl}/network-products`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ networkId: selectedNetwork, productId: p._id })
        })
      ));
      await fetchLinksOnly();
    } catch (err) {
      alert("Виникла помилка під час масового додавання");
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const activeNetworkLinks = links.filter(l => l.networkId === selectedNetwork);

  if (isLoading) return <div className="text-center mt-5"><div className="spinner-border text-primary" role="status"></div></div>;

  return (
    <div className="container-fluid mb-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Асортимент точок продажу</h2>
        <button className="btn btn-outline-secondary" onClick={fetchAll} disabled={isBulkProcessing || loadingIds.length > 0}>
          Оновити базу
        </button>
      </div>
      
      {/* КАРТКА ВИБОРУ МЕРЕЖІ */}
      <div className="card shadow-sm mb-4 border-primary">
        <div className="card-body">
          <label className="form-label fw-bold">Оберіть точку для налаштування асортименту:</label>
          <select 
            className="form-select form-select-lg mb-2"
            value={selectedNetwork} 
            onChange={e => {
              setSelectedNetwork(e.target.value);
              setSearchQuery('');
            }}
          >
            <option value="" disabled>-- Натисніть, щоб обрати мережу --</option>
            {networks.map(n => (
              <option key={n._id} value={n._id}>{n.name} ({n.address || 'Без адреси'})</option>
            ))}
          </select>

          {selectedNetwork && (
            <div className="text-muted small">
              Всього товарів на цій точці: <strong className="text-primary">{activeNetworkLinks.length}</strong> із <strong>{products.length}</strong> можливих
            </div>
          )}
        </div>
      </div>

      {!selectedNetwork ? (
        <div className="alert alert-info text-center py-4">
          Спочатку оберіть мережу зверху, щоб побачити та налаштувати її товари.
        </div>
      ) : (
        <div className="card shadow-sm">
          
          {/* ПАНЕЛЬ ІНСТРУМЕНТІВ */}
          <div className="card-header bg-white p-3">
            <div className="row align-items-center gy-2">
              <div className="col-lg-3 col-md-12">
                <h5 className="mb-0">Список товарів</h5>
              </div>
              
              <div className="col-lg-9 col-md-12">
                <div className="row g-2 align-items-center justify-content-end">
                  <div className="col-auto flex-grow-1 flex-md-grow-0" style={{ minWidth: '200px' }}>
                    <input 
                      type="text" 
                      className="form-control" 
                      placeholder="Пошук (назва, код)..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <div className="col-auto">
                    <select 
                      className="form-select" 
                      value={filterCategory} 
                      onChange={(e) => setFilterCategory(e.target.value)}
                    >
                      {uniqueCategories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-auto">
                    <button 
                      className="btn btn-primary" 
                      onClick={handleAddAllFiltered}
                      disabled={isBulkProcessing || processedProducts.length === 0}
                    >
                      {isBulkProcessing ? (
                        <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Додаємо...</>
                      ) : (
                        'Додати всі показані'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ТАБЛИЦЯ ТОВАРІВ (Додано клас table-sm для компактності) */}
          <div className="table-responsive">
            <table className="table table-hover table-bordered align-middle mb-0 table-sm" style={{ tableLayout: 'fixed' }}>
              <thead className="table-light">
                <tr>
                  <th style={{ width: '8%' }} className="text-center">Фото</th>
                  <th style={{ width: '77%' }}>Назва товару</th>
                  <th style={{ width: '15%' }} className="text-center">Дія</th>
                </tr>
              </thead>
              <tbody>
                {processedProducts.map(p => {
                  const existingLink = links.find(l => l.networkId === selectedNetwork && l.productId === p._id);
                  const isLinked = !!existingLink;
                  const isBtnLoading = loadingIds.includes(p._id);

                  return (
                    <tr key={p._id} className={isLinked ? 'table-success' : ''}>
                      <td className="text-center">
                        {p.Image ? <img src={p.Image} alt="img" className="rounded" style={{ width: '32px', height: '32px', objectFit: 'contain' }} /> : <span className="text-muted small">Немає</span>}
                      </td>
                      <td className="text-wrap text-break p-2">
                        {/* Контейнер для вирівнювання: Назва зліва, Код справа */}
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <span className="fw-bold">{p.Name}</span>
                            {p.NameUkr && <span className="small text-muted ms-2">({p.NameUkr})</span>}
                          </div>
                          {/* Текст коду не буде переноситись (text-nowrap) і завжди буде притиснутий вправо */}
                          <div className="small text-secondary text-nowrap ms-3">
                            Код: {p.Barcode || p.Article || '-'}
                          </div>
                        </div>
                      </td>
                      <td className="text-center p-2">
                        <button 
                          className={`btn btn-sm w-100 ${isLinked ? 'btn-outline-danger' : 'btn-outline-success'}`}
                          onClick={() => toggleProductInNetwork(p._id, isLinked, existingLink?._id)}
                          disabled={isBtnLoading || isBulkProcessing}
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
                    <td colSpan="3" className="text-center p-4 text-muted">
                      За вашим запитом нічого не знайдено
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}