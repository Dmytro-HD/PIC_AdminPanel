import { logger } from '../../utils/logger';
import { useState, useEffect, useMemo } from 'react';
import { fetchApi } from '../../utils/api';
import { toast } from '../../context/ToastContext';

export default function ProductNetworksModal({ isOpen, onClose, product, onSaved }) {
  const [networks, setNetworks] = useState([]);
  const [selectedNetworkIds, setSelectedNetworkIds] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isOpen && product) {
      const loadData = async () => {
        setIsLoading(true);
        try {
          const [netsRes, linksRes] = await Promise.all([
            fetchApi('/networks'),
            fetchApi(`/network-products/product/${product._id}`)
          ]);

          const netsData = await netsRes.json();
          const linkedNetIds = await linksRes.json();

          setNetworks(netsData);
          setSelectedNetworkIds(linkedNetIds.map(String));
        } catch (err) {
          logger.error('operation.failed', { error: err, source: 'ProductNetworksModal' });
          toast.error("Помилка завантаження точок продажу");
        } finally {
          setIsLoading(false);
        }
      };

      loadData();
    }
  }, [isOpen, product]);

  const filteredNetworks = useMemo(() => {
    if (!searchQuery.trim()) return networks;
    const q = searchQuery.toLowerCase();
    return networks.filter(n => 
      (n.name && n.name.toLowerCase().includes(q)) ||
      (n.address && n.address.toLowerCase().includes(q))
    );
  }, [networks, searchQuery]);

  if (!isOpen || !product) return null;

  const handleToggleNetwork = (netId) => {
    const strId = String(netId);
    setSelectedNetworkIds(prev => 
      prev.includes(strId) ? prev.filter(id => id !== strId) : [...prev, strId]
    );
  };

  const handleSelectAll = () => {
    setSelectedNetworkIds(networks.map(n => String(n._id)));
  };

  const handleDeselectAll = () => {
    setSelectedNetworkIds([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetchApi(`/network-products/product/${product._id}`, {
        method: 'PUT',
        body: JSON.stringify({ networkIds: selectedNetworkIds, expectedMatrixIds: Object.fromEntries(networks.map(network => [network._id, network.activeMatrixId || null])) })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Помилка збереження прив'язки");
      }

      toast.success(`Прив'язку до ${selectedNetworkIds.length} точок оновлено`);
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      logger.error('operation.failed', { error: err, source: 'ProductNetworksModal' });
      toast.error(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(3px)' }}>
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div className="modal-content border-0 shadow-lg rounded-4">
          
          <div className="modal-header border-bottom-0 pb-0 pt-4 px-4">
            <div>
              <h5 className="modal-title fw-bold text-dark d-flex align-items-center mb-1">
                <i className="bi bi-shop text-primary me-2 fs-4"></i> Прив'язка до точок продажу (ТТ)
              </h5>
              <div className="text-muted small">
                Товар: <strong className="text-dark">{product.name_en}</strong> {product.barcode && `(${product.barcode})`}
              </div>
            </div>
            <button type="button" className="btn-close shadow-none" onClick={onClose} disabled={isSaving}></button>
          </div>

          <div className="modal-body px-4 pt-3">
            
            {/* Панель пошуку та керування масовим вибором */}
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
              <div className="input-group" style={{ maxWidth: '300px' }}>
                <span className="input-group-text bg-white border text-muted">
                  <i className="bi bi-search"></i>
                </span>
                <input 
                  type="text" 
                  className="form-control border-start-0 shadow-none px-0" 
                  placeholder="Пошук точок..." 
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="d-flex gap-2">
                <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill px-3" onClick={handleSelectAll} disabled={isLoading || networks.length === 0}>
                  Обрати всі ({networks.length})
                </button>
                <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill px-3" onClick={handleDeselectAll} disabled={isLoading || selectedNetworkIds.length === 0}>
                  Зняти всі
                </button>
              </div>
            </div>

            {/* Список точок продажу з чекбоксами */}
            <div className="border rounded-3 bg-light p-3" style={{ maxHeight: '350px', overflowY: 'auto' }}>
              {isLoading ? (
                <div className="text-center py-4 text-muted">
                  <div className="spinner-border spinner-border-sm text-primary me-2"></div>
                  Завантаження точок...
                </div>
              ) : filteredNetworks.length === 0 ? (
                <div className="text-center py-4 text-muted">
                  <i className="bi bi-shop fs-2 d-block mb-1 opacity-25"></i>
                  {searchQuery ? 'Точок за вашим запитом не знайдено' : 'Немає точок продажу'}
                </div>
              ) : (
                <div className="row g-2">
                  {filteredNetworks.map(net => {
                    const isChecked = selectedNetworkIds.includes(String(net._id));
                    return (
                      <div className="col-12 col-md-6" key={net._id}>
                        <div 
                          className={`form-check p-3 rounded-3 border bg-white d-flex align-items-center justify-content-between ${isChecked ? 'border-primary bg-primary bg-opacity-10' : ''}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => handleToggleNetwork(net._id)}
                        >
                          <div className="d-flex align-items-center">
                            <input 
                              className="form-check-input shadow-none me-3 ms-0 mt-0" 
                              type="checkbox" 
                              id={`netCheck-${net._id}`}
                              checked={isChecked}
                              onChange={() => {}} // handled by div onClick
                              style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                            />
                            <div>
                              <label className="form-check-label fw-semibold text-dark mb-0 d-block" style={{ cursor: 'pointer' }}>
                                {net.name}
                              </label>
                              <span className="text-muted small d-block" style={{ fontSize: '0.78rem' }}>
                                {net.address || 'Без адреси'}
                              </span>
                            </div>
                          </div>

                          {isChecked && (
                            <span className="badge bg-primary rounded-pill px-2 py-1 ms-2" style={{ fontSize: '0.7rem' }}>
                              Обрано
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-2 text-muted small d-flex justify-content-between">
              <span>Обрано точок: <strong className="text-primary">{selectedNetworkIds.length}</strong> з {networks.length}</span>
            </div>

          </div>

          <div className="modal-footer border-top-0 px-4 pb-4 pt-2">
            <button type="button" className="btn btn-light text-secondary rounded-pill px-4" onClick={onClose} disabled={isSaving}>
              Скасувати
            </button>
            <button type="button" className="btn btn-primary rounded-pill px-4" onClick={handleSubmit} disabled={isSaving || isLoading}>
              {isSaving ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Збереження...
                </>
              ) : (
                'Зберегти прив\'язку'
              )}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
