import { useState, useEffect } from 'react';

export default function NetworkModal({ isOpen, onClose, onSave, initialData }) {
  const [formData, setFormData] = useState({ name: '', address: '' });

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        address: initialData.address || ''
      });
    } else {
      setFormData({ name: '', address: '' });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(initialData ? initialData._id : null, formData);
  };

  return (
    <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content shadow">
          
          <div className="modal-header bg-dark text-white">
            <h5 className="modal-title">{initialData ? 'Редагувати мережу' : 'Нова мережа'}</h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>

          <div className="modal-body">
            <form id="networkForm" onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label">Назва мережі *</label>
                <input 
                  type="text" 
                  className="form-control" 
                  name="name" 
                  value={formData.name} 
                  onChange={handleChange} 
                  required 
                  placeholder="Наприклад: АТБ, Сільпо"
                />
              </div>
              <div className="mb-3">
                <label className="form-label">Адреса</label>
                <input 
                  type="text" 
                  className="form-control" 
                  name="address" 
                  value={formData.address} 
                  onChange={handleChange} 
                  placeholder="Вулиця, місто..."
                />
              </div>
            </form>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Скасувати</button>
            <button type="submit" form="networkForm" className="btn btn-success">Зберегти</button>
          </div>

        </div>
      </div>
    </div>
  );
}