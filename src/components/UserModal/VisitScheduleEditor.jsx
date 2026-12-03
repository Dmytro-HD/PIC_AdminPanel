import { useState } from 'react';

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

export default function VisitScheduleEditor({ networks, selectedIds, schedule, onToggleNetwork, onToggleDay, onSetDays, loading, disabled }) {
  const [search, setSearch] = useState('');
  const [onlySelected, setOnlySelected] = useState(false);
  const [dayFilter, setDayFilter] = useState(0);
  const query = search.trim().toLocaleLowerCase('uk');
  const visible = networks.filter(net => `${net.name} ${net.address || ''}`.toLocaleLowerCase('uk').includes(query) &&
    (!onlySelected || selectedIds.includes(net._id)) && (!dayFilter || schedule.some(entry => entry.networkId === net._id && entry.weekdays.includes(dayFilter))));

  return <section className="border rounded-4 p-3 p-md-4 mb-3 bg-light" aria-label="Графік відвідування ТТ">
    <div className="d-flex flex-wrap justify-content-between gap-2 mb-2">
      <h6 className="fw-bold mb-0">Точки та графік відвідування</h6>
      <span className="badge text-bg-primary">Обрано: {selectedIds.length}</span>
    </div>
    <p className="small text-muted mb-3">Оберіть торгову точку та дні її відвідування. Вони з’являться у швидкому доступі на екрані звітів.</p>
    <input type="search" className="form-control mb-3" value={search} onChange={e => setSearch(e.target.value)}
      placeholder="Знайти ТТ за назвою або адресою" aria-label="Пошук торгових точок" />
    <div className="d-flex flex-wrap gap-3 align-items-center mb-3">
      <label className="form-check mb-0"><input className="form-check-input" type="checkbox" checked={onlySelected} onChange={e => setOnlySelected(e.target.checked)} />
        <span className="form-check-label">Лише обрані ТТ</span></label>
      <select className="form-select w-auto" aria-label="Фільтр за днем" value={dayFilter} onChange={e => setDayFilter(Number(e.target.value))}>
        <option value={0}>Усі дні</option>{weekdays.map((day, index) => <option key={day} value={index + 1}>{day}</option>)}
      </select>
    </div>
    <div className="d-flex flex-wrap gap-2 mb-3" aria-label="Кількість ТТ за днями">
      {weekdays.map((day, index) => <span key={day} className="badge text-bg-light border text-secondary p-2">{day}: {schedule.filter(entry => selectedIds.includes(entry.networkId) && entry.weekdays.includes(index + 1)).length}</span>)}
    </div>
    {loading ? <p className="text-muted mb-0">Завантаження магазинів…</p> : <div className="d-flex flex-column gap-2">
      {visible.map(net => {
        const selected = selectedIds.includes(net._id);
        const days = schedule.find(entry => entry.networkId === net._id)?.weekdays || [];
        return <div key={net._id} className={`rounded-3 border p-3 bg-white ${selected ? 'border-primary' : ''}`}>
          <label className="d-flex align-items-start gap-3 mb-0" style={{ cursor: 'pointer', minHeight: 32 }}>
            <input type="checkbox" className="form-check-input flex-shrink-0 mt-1" checked={selected}
              disabled={disabled} onChange={() => onToggleNetwork(net._id)} style={{ width: 20, height: 20 }} />
            <span><strong className="d-block">{net.name}</strong><span className="small text-muted">{net.address || 'Без адреси'}</span></span>
          </label>
          {selected && <div className="mt-3">
            <div className="d-flex gap-2 mb-2">
              <button className="btn btn-sm btn-light border" type="button" disabled={disabled} onClick={() => onSetDays(net._id, [1, 2, 3, 4, 5])}>Будні</button>
              <button className="btn btn-sm btn-light border" type="button" disabled={disabled} onClick={() => onSetDays(net._id, [1, 2, 3, 4, 5, 6, 7])}>Щодня</button>
              <button className="btn btn-sm btn-light border" type="button" disabled={disabled} onClick={() => onSetDays(net._id, [])}>Очистити дні</button>
            </div>
            <div role="group" aria-label={`Дні відвідування: ${net.name}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
              {weekdays.map((label, index) => <button key={label} type="button" disabled={disabled} aria-pressed={days.includes(index + 1)}
                className={`btn px-0 ${days.includes(index + 1) ? 'btn-primary' : 'btn-outline-secondary'}`}
                style={{ minHeight: 44 }} onClick={() => onToggleDay(net._id, index + 1)}>{label}</button>)}
            </div>
            {!days.length && <div className="small text-muted mt-2">ТТ призначена без графіка відвідування.</div>}
          </div>}
        </div>;
      })}
      {!visible.length && <p className="text-muted mb-0">{networks.length ? 'Точок за цим пошуком немає.' : 'Немає доступних торгових точок.'}</p>}
    </div>}
  </section>;
}
