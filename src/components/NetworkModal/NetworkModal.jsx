import { useState, useEffect } from 'react';
import { toast } from '../../context/ToastContext';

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
    if (!formData.name.trim()) return toast.warning("Введіть назву мережі!");
    onSave(initialData ? initialData._id : null, formData);
  };

  return (
    <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(2px)' }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg rounded-4">
          
          <div className="modal-header border-bottom-0 pb-0 pt-4 px-4">
            <h5 className="modal-title fw-bold text-dark">
              {initialData ? 'Редагувати мережу' : 'Нова мережа'}
            </h5>
            <button type="button" className="btn-close shadow-none" onClick={onClose}></button>
          </div>

          <div className="modal-body px-4 pt-3">
            <form id="networkForm" onSubmit={handleSubmit}>
              
              <div className="mb-3">
                <label className="form-label text-muted small fw-medium mb-1">Назва мережі *</label>
                <input 
                  type="text" 
                  className="form-control shadow-none bg-light border-0" 
                  name="name" 
                  value={formData.name} 
                  onChange={handleChange} 
                  required 
                  placeholder="Наприклад: АТБ, Сільпо"
                />
              </div>
              
              <div className="mb-2">
                <label className="form-label text-muted small fw-medium mb-1">Адреса</label>
                <input 
                  type="text" 
                  className="form-control shadow-none bg-light border-0" 
                  name="address" 
                  value={formData.address} 
                  onChange={handleChange} 
                  placeholder="Вулиця, місто..."
                />
              </div>

            </form>
          </div>

          <div className="modal-footer border-top-0 px-4 pb-4 pt-2">
            <button type="button" className="btn btn-light text-secondary rounded-pill px-4" onClick={onClose}>Скасувати</button>
            <button type="submit" form="networkForm" className="btn btn-primary rounded-pill px-4">
              {initialData ? 'Зберегти зміни' : '+ Створити'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}