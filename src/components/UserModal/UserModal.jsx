import { useEffect, useState } from 'react';
import { toast } from '../../context/ToastContext';

import VisitScheduleModal from './VisitScheduleModal';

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

  const [isSaving, setIsSaving] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;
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

    setIsSaving(true);
    try { await onSave(initialData ? initialData._id : null, payload); }
    finally { setIsSaving(false); }
  };

  const showCompanyField = ['company', 'user'].includes(formData.role);
  const showNetworksField = formData.role !== 'guest';

  return (
    <>
    <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(2px)', visibility: scheduleOpen ? 'hidden' : 'visible' }}>
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content border-0 shadow-lg rounded-4">
          
          <div className="modal-header border-bottom-0 pb-0 pt-4 px-4">
            <h5 className="modal-title fw-bold text-dark">
              {initialData ? 'Редагувати користувача' : 'Новий користувач'}
            </h5>
            <button type="button" className="btn-close shadow-none" onClick={onClose} disabled={isSaving}></button>
          </div>

          <div className="modal-body px-4 pt-3">
            <form id="userForm" onSubmit={handleSubmit}><fieldset disabled={isSaving}>
              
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

              {showNetworksField && <div className="border rounded-3 p-3 mb-3">
                <div className="fw-semibold mb-1">Точки та графік відвідування</div>
                <div className="small text-muted mb-2">Призначено: {formData.networks.length} ТТ · З графіком: {formData.visitSchedule.filter(entry => entry.weekdays.length).length}</div>
                <button type="button" className="btn btn-outline-primary" onClick={() => setScheduleOpen(true)}>Відкрити графік ТТ</button>
              </div>}

              {isAdmin && (
                <div className="form-check mb-3">
                  <input className="form-check-input" type="checkbox" id="can-view-all-networks"
                    checked={formData.role === 'admin' || formData.canViewAllNetworks}
                    disabled={formData.role === 'admin'}
                    onChange={event => setFormData(previous => ({ ...previous, canViewAllNetworks: event.target.checked }))} />
                  <label className="form-check-label" htmlFor="can-view-all-networks">Дозволити перегляд усіх магазинів на клієнті</label>
                </div>
              )}
            </fieldset></form>
          </div>

          <div className="modal-footer border-top-0 px-4 pb-4 pt-2">
            <button type="button" className="btn btn-light text-secondary rounded-pill px-4" onClick={onClose} disabled={isSaving}>Скасувати</button>
            <button type="submit" form="userForm" className="btn btn-primary rounded-pill px-4" disabled={isSaving}>
              {isSaving ? 'Збереження…' : initialData ? 'Зберегти зміни' : '+ Створити'}
            </button>
          </div>

        </div>
      </div>
    </div>
    {scheduleOpen && <VisitScheduleModal user={formData} draft onClose={() => setScheduleOpen(false)}
      onSave={async patch => { setFormData(previous => ({ ...previous, ...patch })); return true; }} />}
    </>
  );
}
