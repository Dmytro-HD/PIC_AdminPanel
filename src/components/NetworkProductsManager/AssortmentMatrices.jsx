import { useEffect, useState } from 'react';
import { fetchApi } from '../../utils/api';
import { logger } from '../../utils/logger';
import { toast } from '../../context/ToastContext';

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Не вдалося оновити матриці');
  return data;
}

export default function AssortmentMatrices({ network, disabled, onBusyChange, onChanged }) {
  const [matrices, setMatrices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [copyFromActive, setCopyFromActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const path = `/networks/${network._id}/matrices`;
  const activeId = network.activeMatrixId || '';

  useEffect(() => {
    let cancelled = false;
    fetchApi(path, { cache: 'no-store' }).then(readResponse).then(data => {
      if (!cancelled) { setMatrices(data.matrices); setError(''); }
    }).catch(err => { if (!cancelled) setError(err.message); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [path, activeId]);

  const activate = async matrixId => readResponse(await fetchApi(`${path}/activate`, {
    method: 'POST', body: JSON.stringify({ matrixId: matrixId || null, expectedMatrixId: activeId || null }),
  }));
  const run = async operation => {
    if (busy || disabled) return;
    setBusy(true); onBusyChange(true);
    try { await operation(); await onChanged(); }
    catch (err) { logger.error('assortment.matrix.failed', { error: err }); toast.error(err.message); }
    finally { setBusy(false); onBusyChange(false); }
  };
  const create = event => {
    event.preventDefault();
    if (!title.trim()) return;
    void run(async () => {
      const created = await readResponse(await fetchApi(path, { method: 'POST',
        body: JSON.stringify({ title: title.trim(), copyFromActive, expectedMatrixId: activeId || null }) }));
      setMatrices(previous => [...previous, created]);
      setTitle('');
      await activate(created._id);
      toast.success('Матрицю створено та активовано');
    });
  };

  return <section className="border rounded-4 p-3 p-md-4 mb-4" aria-label="Матриці асортименту">
    <h5 className="fw-semibold mb-2">Матриці асортименту</h5>
    <p className="text-muted small">Збережіть асортимент під окремою назвою, перемикайте матриці та повертайте попередню. Редагується обрана активна матриця.</p>
    {error && <div className="alert alert-warning">{error}. Перевірте, що backend оновлено.</div>}
    <fieldset disabled={disabled || busy || loading || !!error}>
      <label className="form-label" htmlFor="active-assortment">Активна матриця</label>
      <select id="active-assortment" className="form-select mb-3" value={activeId}
        onChange={event => { const id = event.target.value; void run(async () => { await activate(id); toast.success('Активну матрицю змінено'); }); }}>
        <option value="">Початковий асортимент</option>
        {matrices.map(matrix => <option key={matrix._id} value={matrix._id}>{matrix.title}</option>)}
      </select>
      <form onSubmit={create}>
        <label className="form-label" htmlFor="matrix-title">Назва нової матриці</label>
        <div className="d-flex flex-wrap gap-2">
          <input id="matrix-title" className="form-control" style={{ flex: '1 1 240px' }} value={title} maxLength={120} required
            placeholder="Наприклад: Зимовий асортимент" onChange={event => setTitle(event.target.value)} />
          <button className="btn btn-primary" type="submit">{busy ? 'Збереження…' : 'Створити та активувати'}</button>
        </div>
        <label className="form-check mt-3">
          <input type="checkbox" className="form-check-input" checked={copyFromActive} onChange={event => setCopyFromActive(event.target.checked)} />
          <span className="form-check-label">Скопіювати товари поточної матриці</span>
        </label>
      </form>
    </fieldset>
  </section>;
}
