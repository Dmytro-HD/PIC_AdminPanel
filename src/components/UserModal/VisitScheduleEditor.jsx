import { useState } from 'react';
import './VisitScheduleEditor.css';

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

export default function VisitScheduleEditor({ networks, selectedIds, schedule, onToggleNetwork, onToggleDay, onSetDays, loading, disabled }) {
  const [search, setSearch] = useState('');
  const [onlySelected, setOnlySelected] = useState(false);
  const [dayFilter, setDayFilter] = useState(0);
  const query = search.trim().toLocaleLowerCase('uk');
  const visible = networks.filter(net => `${net.name} ${net.address || ''}`.toLocaleLowerCase('uk').includes(query) &&
    (!onlySelected || selectedIds.includes(net._id)) && (!dayFilter || schedule.some(entry => entry.networkId === net._id && entry.weekdays.includes(dayFilter))));

  return <section className="visit-editor" aria-label="Графік відвідування ТТ">
    <div className="visit-editor-tools">
      <input type="search" className="form-control form-control-sm" value={search} onChange={e => setSearch(e.target.value)}
        placeholder="Пошук ТТ…" aria-label="Пошук торгових точок" />
      <select className="form-select form-select-sm" aria-label="Фільтр за днем" value={dayFilter} onChange={e => setDayFilter(Number(e.target.value))}>
        <option value={0}>Усі дні</option>{weekdays.map((day, index) => <option key={day} value={index + 1}>{day}</option>)}
      </select>
      <label className="visit-editor-selected"><input className="form-check-input m-0" type="checkbox" checked={onlySelected} onChange={e => setOnlySelected(e.target.checked)} />
        Обрані <span className="text-muted">{selectedIds.length}</span></label>
    </div>
    {loading ? <div className="text-muted small py-3">Завантаження…</div> : <div className="visit-editor-list">
      {visible.map(net => {
        const selected = selectedIds.includes(net._id);
        const days = schedule.find(entry => entry.networkId === net._id)?.weekdays || [];
        return <div key={net._id} className={`visit-editor-row ${selected ? 'is-selected' : ''}`}>
          <label className="visit-editor-store">
            <input type="checkbox" className="form-check-input m-0 flex-shrink-0" checked={selected}
              disabled={disabled} onChange={() => onToggleNetwork(net._id)} />
            <span className="visit-editor-store-text"><strong title={net.name}>{net.name}</strong><small title={net.address}>{net.address || 'Без адреси'}</small></span>
          </label>
          <div className="visit-editor-days" role="group" aria-label={`Дні відвідування: ${net.name}`}>
            {weekdays.map((label, index) => <button key={label} type="button" disabled={disabled || !selected} aria-pressed={days.includes(index + 1)}
              className={`visit-editor-day ${selected && days.includes(index + 1) ? 'is-active' : ''}`}
              onClick={() => onToggleDay(net._id, index + 1)}>{label}</button>)}
            <select value="" className="visit-editor-presets" aria-label={`Швидкий вибір днів: ${net.name}`} disabled={disabled || !selected}
              onChange={event => onSetDays(net._id, event.target.value === 'weekdays' ? [1, 2, 3, 4, 5] : event.target.value === 'all' ? [1, 2, 3, 4, 5, 6, 7] : [])}>
              <option value="" disabled>⋯</option><option value="weekdays">Будні</option><option value="all">Щодня</option><option value="clear">Очистити</option>
            </select>
          </div>
        </div>;
      })}
      {!visible.length && <div className="text-muted small py-3">Точок не знайдено</div>}
    </div>}
  </section>;
}
