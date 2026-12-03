import { useEffect, useState } from 'react';
import { fetchApi } from '../../utils/api';
import VisitScheduleEditor from './VisitScheduleEditor';

export default function VisitScheduleModal({ user, onClose, onSave, draft = false }) {
  const [selectedIds, setSelectedIds] = useState(() => user.networks || []);
  const [schedule, setSchedule] = useState(() => user.visitSchedule || []);
  const [networks, setNetworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    fetchApi('/networks', { cache: 'no-store' }).then(async res => {
      if (!res.ok) throw new Error('Не вдалося завантажити торгові точки');
      const data = await res.json();
      if (active) { setNetworks(data); setLoaded(true); }
    }).catch(err => { if (active) setError(err.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const toggleNetwork = id => {
    if (selectedIds.includes(id)) {
      setSelectedIds(previous => previous.filter(value => value !== id));
      setSchedule(previous => previous.filter(entry => entry.networkId !== id));
    } else setSelectedIds(previous => [...previous, id]);
  };
  const setDays = (networkId, weekdays) => setSchedule(previous => [
    ...previous.filter(entry => entry.networkId !== networkId), ...(weekdays.length ? [{ networkId, weekdays }] : []),
  ]);
  const toggleDay = (id, day) => {
    const days = schedule.find(entry => entry.networkId === id)?.weekdays || [];
    setDays(id, days.includes(day) ? days.filter(value => value !== day) : [...days, day].sort());
  };
  const save = async () => {
    if (saving) return;
    setError('');
    setSaving(true);
    try { if (await onSave({ networks: selectedIds, visitSchedule: schedule })) onClose(); }
    catch (err) { setError(err.message); }
    finally { setSaving(false); }
  };
  return <div className="modal show d-block" role="dialog" aria-modal="true" aria-labelledby="schedule-modal-title"
    style={{ backgroundColor: 'rgba(15,23,42,.5)' }}>
    <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable modal-fullscreen-md-down">
      <div className="modal-content border-0 rounded-4 shadow-lg">
        <div className="modal-header px-4">
          <div><h4 id="schedule-modal-title" className="modal-title fw-bold">Графік торгових точок</h4>
            <div className="text-muted small">{user.name || 'Новий користувач'}</div></div>
          <button type="button" className="btn-close" aria-label="Закрити" disabled={saving} onClick={onClose} />
        </div>
        <div className="modal-body p-3 p-md-4">
          {error && <div className="alert alert-danger">{error}</div>}
          <VisitScheduleEditor networks={networks} selectedIds={selectedIds} schedule={schedule}
            loading={loading} disabled={saving} onToggleNetwork={toggleNetwork} onToggleDay={toggleDay} onSetDays={setDays} />
        </div>
        <div className="modal-footer justify-content-between px-4">
          <span className="small text-muted">{draft ? 'Застосуйте графік, потім збережіть користувача.' : 'Зміни зберігаються окремо від інших даних користувача.'}</span>
          <div className="d-flex gap-2"><button className="btn btn-light" disabled={saving} onClick={onClose}>Скасувати</button>
            <button className="btn btn-primary" disabled={saving || loading || !loaded} onClick={save}>
              {saving ? 'Збереження…' : draft ? 'Застосувати графік' : 'Зберегти графік'}
            </button></div>
        </div>
      </div>
    </div>
  </div>;
}
