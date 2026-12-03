import { logger } from '../../utils/logger';
import { useEffect, useState } from 'react';
import { fetchApi } from '../../utils/api';
import { toast } from '../../context/ToastContext';

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

export default function UserModal({ isOpen, onClose, onSave, initialData, loggedInUser }) {
  const isCompanyRole = loggedInUser?.role === 'company';
  const isAdmin = loggedInUser?.role === 'admin';
  const userCompany = loggedInUser?.company || '';

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    password: '', 
    role: isCompanyRole ? 'user' : 'guest',
    company: isCompanyRole ? userCompany : '',
    networks: [],
    canViewAllNetworks: false,
    visitSchedule: [],
  });

  const [availableNetworks, setAvailableNetworks] = useState([]);
  const [isLoadingNetworks, setIsLoadingNetworks] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const loadNetworks = async () => {
        setIsLoadingNetworks(true);
        try {
          const res = await fetchApi('/networks');
          setAvailableNetworks(await res.json());
        } catch (err) {
          logger.error('operation.failed', { error: err, source: 'UserModal' });

        } finally {
          setIsLoadingNetworks(false);
        }
      };
      loadNetworks();
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        username: initialData.username || '',
        password: '',
        role: isCompanyRole ? 'user' : (initialData.role || 'guest'),
        company: isCompanyRole ? userCompany : (initialData.company || ''),
        networks: initialData.networks || [],
        canViewAllNetworks: initialData.canViewAllNetworks === true,
        visitSchedule: initialData.visitSchedule || [],
      });
    } else {
      setFormData({ 
        name: '', 
        username: '', 
        password: '', 
        role: isCompanyRole ? 'user' : 'guest', 
        company: isCompanyRole ? userCompany : '', 
        networks: [],
        canViewAllNetworks: false,
        visitSchedule: [],
      });
    }
  }, [initialData, isOpen, isCompanyRole, userCompany]);

  if (!isOpen) return null;

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleNetworkToggle = (networkId) => {
    setFormData(prev => {
      const isSelected = prev.networks.includes(networkId);
      if (isSelected) {
        return { ...prev, networks: prev.networks.filter(id => id !== networkId), visitSchedule: prev.visitSchedule.filter(entry => entry.networkId !== networkId) };
      } else {
        return { ...prev, networks: [...prev.networks, networkId] };
      }
    });
  };

  const toggleVisitDay = (networkId, weekday) => setFormData(previous => {
    const entry = previous.visitSchedule.find(item => item.networkId === networkId);
    const days = entry?.weekdays || [];
    const nextDays = days.includes(weekday) ? days.filter(day => day !== weekday) : [...days, weekday].sort();
    const schedule = previous.visitSchedule.filter(item => item.networkId !== networkId);
    return { ...previous, visitSchedule: nextDays.length ? [...schedule, { networkId, weekdays: nextDays }] : schedule };
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.username.trim()) return toast.warning("Ім'я та логін є обов'язковими!");
    
    if (formData.role === 'user' && !formData.company) {
      return toast.warning("Користувач з роллю 'user' обов'язково повинен мати прив'язану фірму (company)!");
    }

    if (!initialData && formData.role !== 'guest' && !formData.password) {
      return toast.warning("Пароль є обов'язковим для цієї ролі!");
    }

    const payload = { ...formData };
    if (!isAdmin) delete payload.canViewAllNetworks;
    
    if (formData.role !== 'user' && formData.role !== 'company') payload.company = '';
    if (formData.role === 'guest') { payload.networks = []; payload.visitSchedule = []; }
    
    if (initialData && !payload.password) {
      delete payload.password;
    }

    onSave(initialData ? initialData._id : null, payload);
  };

  const showCompanyField = ['company', 'user'].includes(formData.role);
  const showNetworksField = formData.role !== 'guest';

  return (
    <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(2px)' }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg rounded-4">
          
          <div className="modal-header border-bottom-0 pb-0 pt-4 px-4">
            <h5 className="modal-title fw-bold text-dark">
              {initialData ? 'Редагувати користувача' : 'Новий користувач'}
            </h5>
            <button type="button" className="btn-close shadow-none" onClick={onClose}></button>
          </div>

          <div className="modal-body px-4 pt-3">
            <form id="userForm" onSubmit={handleSubmit}>
              
              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label text-muted small fw-medium mb-1">Повне ім'я *</label>
                  <input type="text" className="form-control shadow-none bg-light border-0" name="name" value={formData.name} onChange={handleChange} required placeholder="Іван Іваненко" />
                </div>
                <div className="col-md-6">
                  <label className="form-label text-muted small fw-medium mb-1">Логін (username) *</label>
                  <input type="text" className="form-control shadow-none bg-light border-0" name="username" value={formData.username} onChange={handleChange} required placeholder="ivan_admin" />
                </div>
              </div>

              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label text-muted small fw-medium mb-1">Роль *</label>
                  <select 
                    className="form-select shadow-none bg-light border-0" 
                    name="role" 
                    value={formData.role} 
                    onChange={handleChange} 
                    required
                    disabled={isCompanyRole}
                  >
                    {!isCompanyRole && <option value="admin">Admin (Повний доступ)</option>}
                    {!isCompanyRole && <option value="company">Company (Доступ до своїх)</option>}
                    <option value="user">User (Менеджер точки)</option>
                  </select>
                  {isCompanyRole && (
                    <div className="form-text mt-1 text-primary small" style={{ fontSize: '0.75rem' }}>
                      <i className="bi bi-lock-fill me-1"></i>Ви можете створювати акаунти тільки з роллю User
                    </div>
                  )}
                </div>
                <div className="col-md-6">
                  <label className="form-label text-muted small fw-medium mb-1">Пароль {initialData ? '(тільки для зміни)' : '*'}</label>
                  <input 
                    type="password" 
                    className="form-control shadow-none bg-light border-0" 
                    name="password" 
                    value={formData.password} 
                    onChange={handleChange} 
                    placeholder={initialData ? "Залишити пустим" : "••••••••"}
                  />
                </div>
              </div>

              {/* Умовне поле Company */}
              {showCompanyField && (
                <div className="mb-3 p-3 bg-light rounded-3 border">
                  <label className="form-label text-muted small fw-medium mb-1">Компанія / Фірма *</label>
                  <input 
                    type="text" 
                    className="form-control shadow-none bg-white border" 
                    name="company" 
                    value={formData.company} 
                    onChange={handleChange} 
                    required={formData.role === 'user'} 
                    disabled={isCompanyRole}
                    placeholder="Назва компанії"
                  />
                  {isCompanyRole ? (
                    <div className="form-text mt-1 text-primary small" style={{ fontSize: '0.75rem' }}>
                      <i className="bi bi-lock-fill me-1"></i>Користувач буде автоматично прив'язаний до вашої фірми ({userCompany})
                    </div>
                  ) : (
                    formData.role === 'user' && <div className="form-text mt-1" style={{ fontSize: '0.75rem' }}>Для ролі User це поле є обов'язковим.</div>
                  )}
                </div>
              )}

              {/* Умовне поле Networks (тільки для User) */}
              {showNetworksField && (
                <div className="mb-3 p-3 bg-light rounded-3 border">
                  <label className="form-label text-muted small fw-medium mb-2">Призначені точки (Мережі)</label>
                  {isLoadingNetworks ? (
                    <div className="text-muted small">Завантаження мереж...</div>
                  ) : availableNetworks.length === 0 ? (
                    <div className="text-muted small">Мереж ще не створено</div>
                  ) : (
                    <div className="network-checkbox-list" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                      {availableNetworks.map(net => (
                        <div className="form-check mb-1" key={net._id}>
                          <input 
                            className="form-check-input shadow-none" 
                            type="checkbox" 
                            id={`net-${net._id}`}
                            checked={formData.networks.includes(net._id)}
                            onChange={() => handleNetworkToggle(net._id)}
                          />
                          <label className="form-check-label text-dark small" htmlFor={`net-${net._id}`}>
                            {net.name} {net.address && `(${net.address})`}
                          </label>
                          {formData.networks.includes(net._id) && <div className="d-flex flex-wrap gap-1 mt-2 mb-3">
                            {weekdays.map((label, index) => {
                              const checked = formData.visitSchedule.some(entry => entry.networkId === net._id && entry.weekdays.includes(index + 1));
                              return <button key={label} type="button" aria-pressed={checked}
                                className={`btn btn-sm ${checked ? 'btn-primary' : 'btn-outline-secondary'}`}
                                title={`Відвідування: ${label}`} onClick={() => toggleVisitDay(net._id, index + 1)}>{label}</button>;
                            })}
                          </div>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {isAdmin && (
                <div className="form-check mb-3">
                  <input className="form-check-input" type="checkbox" id="can-view-all-networks"
                    checked={formData.role === 'admin' || formData.canViewAllNetworks}
                    disabled={formData.role === 'admin'}
                    onChange={event => setFormData(previous => ({ ...previous, canViewAllNetworks: event.target.checked }))} />
                  <label className="form-check-label" htmlFor="can-view-all-networks">Дозволити перегляд усіх магазинів на клієнті</label>
                </div>
              )}
            </form>
          </div>

          <div className="modal-footer border-top-0 px-4 pb-4 pt-2">
            <button type="button" className="btn btn-light text-secondary rounded-pill px-4" onClick={onClose}>Скасувати</button>
            <button type="submit" form="userForm" className="btn btn-primary rounded-pill px-4">
              {initialData ? 'Зберегти зміни' : '+ Створити'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
