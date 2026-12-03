import { logger } from '../../utils/logger';
import { useState, useMemo } from 'react';
import { fetchApi } from '../../utils/api';
import { toast } from '../../context/ToastContext';

export default function CopyNetworkProductsModal({ isOpen, onClose, networks, targetNetworkId, links, onSuccess }) {
  const [sourceNetworkId, setSourceNetworkId] = useState('');
  const [mode, setMode] = useState('append'); // 'append' | 'replace'
  const [isSubmitting, setIsSubmitting] = useState(false);

  const targetNetwork = useMemo(() => networks.find(n => n._id === targetNetworkId), [networks, targetNetworkId]);
  const availableSources = useMemo(() => networks.filter(n => n._id !== targetNetworkId), [networks, targetNetworkId]);

  const sourceProductsCount = useMemo(() => {
    if (!sourceNetworkId) return 0;
    return links.filter(l => l.networkId === sourceNetworkId).length;
  }, [links, sourceNetworkId]);

  const targetProductsCount = useMemo(() => {
    if (!targetNetworkId) return 0;
    return links.filter(l => l.networkId === targetNetworkId).length;
  }, [links, targetNetworkId]);

  const missingProductsCount = useMemo(() => {
    if (!sourceNetworkId || !targetNetworkId) return 0;
    const sourceProdIds = new Set(
      links.filter(l => l.networkId === sourceNetworkId)
        .map(l => typeof l.productId === 'object' ? l.productId._id : l.productId)
    );
    const targetProdIds = new Set(
      links.filter(l => l.networkId === targetNetworkId)
        .map(l => typeof l.productId === 'object' ? l.productId._id : l.productId)
    );
    let count = 0;
    sourceProdIds.forEach(id => {
      if (!targetProdIds.has(id)) count++;
    });
    return count;
  }, [links, sourceNetworkId, targetNetworkId]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!sourceNetworkId) return toast.warning("Оберіть точку-джерело!");
    if (sourceProductsCount === 0) return toast.warning("В обраній точці-джерелі немає товарів!");

    setIsSubmitting(true);
    try {
      const res = await fetchApi('/network-products/copy', {
        method: 'POST',
        body: JSON.stringify({
          sourceNetworkId,
          targetNetworkId,
          mode,
          expectedMatrixId: targetNetwork?.activeMatrixId || null,
          expectedSourceMatrixId: networks.find(network => network._id === sourceNetworkId)?.activeMatrixId || null
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Помилка копіювання асортименту');
      }

      const data = await res.json();
      toast.success(data.message || `Скопійовано ${data.count} товарів`);
      onSuccess();
      onClose();
    } catch (err) {
      logger.error('operation.failed', { error: err, source: 'CopyNetworkProductsModal' });
      toast.error(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(3px)' }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg rounded-4">
          
          <div className="modal-header border-bottom-0 pb-0 pt-4 px-4">
            <h5 className="modal-title fw-bold text-dark d-flex align-items-center">
              <i className="bi bi-copy text-primary me-2 fs-4"></i> Скопіювати асортимент ТТ
            </h5>
            <button type="button" className="btn-close shadow-none" onClick={onClose} disabled={isSubmitting}></button>
          </div>

          <div className="modal-body px-4 pt-3">
            <form id="copyForm" onSubmit={handleSubmit}>
              
              {/* Інформація про цільову точку */}
              <div className="p-3 bg-light rounded-3 border mb-3">
                <span className="text-muted small fw-medium d-block mb-1">Цільова точка (куди додаємо):</span>
                <span className="fw-bold text-dark fs-6">
                  {targetNetwork ? `${targetNetwork.name} ${targetNetwork.address ? `(${targetNetwork.address})` : ''}` : 'Не обрано'}
                </span>
                <span className="badge bg-secondary ms-2">{targetProductsCount} товарів зараз</span>
              </div>

              {/* Джерело */}
              <div className="mb-3">
                <label className="form-label text-muted small fw-medium mb-1">Джерело (з якої ТТ копіюємо) *</label>
                <select 
                  className="form-select shadow-none bg-light border-0" 
                  value={sourceNetworkId} 
                  onChange={(e) => setSourceNetworkId(e.target.value)} 
                  required
                >
                  <option value="">-- Оберіть точку джерела --</option>
                  {availableSources.map(net => {
                    const count = links.filter(l => l.networkId === net._id).length;
                    return (
                      <option key={net._id} value={net._id}>
                        {net.name} {net.address && `(${net.address})`} — {count} товарів
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Статистика перед копіюванням */}
              {sourceNetworkId && (
                <div className="p-3 bg-primary bg-opacity-10 border border-primary border-opacity-25 rounded-3 mb-3">
                  <div className="d-flex justify-content-between mb-1">
                    <span className="small text-muted">Всього в джерелі:</span>
                    <span className="small fw-bold text-dark">{sourceProductsCount} товарів</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span className="small text-muted">Нових (буде додано):</span>
                    <span className="small fw-bold text-success">+{mode === 'replace' ? sourceProductsCount : missingProductsCount} товарів</span>
                  </div>
                </div>
              )}

              {/* Режим копіювання */}
              <div className="mb-2">
                <label className="form-label text-muted small fw-medium mb-2">Режим копіювання:</label>
                
                <div className="form-check mb-2">
                  <input 
                    className="form-check-input shadow-none" 
                    type="radio" 
                    name="copyMode" 
                    id="modeAppend" 
                    value="append"
                    checked={mode === 'append'}
                    onChange={() => setMode('append')}
                  />
                  <label className="form-check-label text-dark small" htmlFor="modeAppend">
                    <span className="fw-semibold">Додати нові</span> — зберегти існуючі товари точки та додати тільки відсутні
                  </label>
                </div>

                <div className="form-check">
                  <input 
                    className="form-check-input shadow-none" 
                    type="radio" 
                    name="copyMode" 
                    id="modeReplace" 
                    value="replace"
                    checked={mode === 'replace'}
                    onChange={() => setMode('replace')}
                  />
                  <label className="form-check-label text-dark small" htmlFor="modeReplace">
                    <span className="fw-semibold text-danger">Замінити асортимент</span> — повністю очистити цільову ТТ та скопіювати з джерела
                  </label>
                </div>
              </div>

            </form>
          </div>

          <div className="modal-footer border-top-0 px-4 pb-4 pt-2">
            <button type="button" className="btn btn-light text-secondary rounded-pill px-4" onClick={onClose} disabled={isSubmitting}>
              Скасувати
            </button>
            <button type="submit" form="copyForm" className="btn btn-primary rounded-pill px-4" disabled={isSubmitting || !sourceNetworkId}>
              {isSubmitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Копіювання...
                </>
              ) : (
                'Скопіювати асортимент'
              )}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
