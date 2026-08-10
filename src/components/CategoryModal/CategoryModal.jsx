import { useState, useEffect } from 'react';
import { toast } from '../../context/ToastContext';

export default function CategoryModal({ isOpen, onClose, onSave, initialData }) {
  const [formData, setFormData] = useState({
    name_en: '',
    name_uk: '',
    isActive: true
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        name_en: initialData.name_en || '',
        name_uk: initialData.translations?.uk || '',
        isActive: initialData.isActive !== undefined ? initialData.isActive : true
      });
    } else {
      setFormData({ name_en: '', name_uk: '', isActive: true });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name_en.trim()) return toast.warning("Введіть оригінальну назву!");

    const payload = {
      name_en: formData.name_en,
      translations: {
        uk: formData.name_uk
      },
      isActive: formData.isActive
    };

    onSave(initialData ? initialData._id : null, payload);
  };

  return (
    <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(2px)' }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg rounded-4">
          
          <div className="modal-header border-bottom-0 pb-0 pt-4 px-4">
            <h5 className="modal-title fw-bold text-dark">
              {initialData ? 'Редагування категорії' : 'Додати нову категорію'}
            </h5>
            <button type="button" className="btn-close shadow-none" onClick={onClose}></button>
          </div>

          <div className="modal-body px-4 pt-3">
            <form id="categoryForm" onSubmit={handleSubmit}>
              
              <div className="mb-3">
                <label className="form-label text-muted small fw-medium mb-1">Оригінальна назва (EN) *</label>
                <input 
                  type="text" 
                  className="form-control shadow-none bg-light border-0" 
                  name="name_en" 
                  value={formData.name_en} 
                  onChange={handleChange} 
                  required 
                />
              </div>

              <div className="mb-4">
                <label className="form-label text-muted small fw-medium mb-1">Переклад (UK)</label>
                <input 
                  type="text" 
                  className="form-control shadow-none bg-light border-0" 
                  name="name_uk" 
                  value={formData.name_uk} 
                  onChange={handleChange} 
                />
              </div>

              {/* Перемикач статусу (Switch) */}
              <div className="form-check form-switch d-flex align-items-center gap-2 ps-0 mb-2">
                <input 
                  className="form-check-input ms-0 mt-0" 
                  type="checkbox" 
                  role="switch" 
                  id="isActiveSwitch" 
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                  style={{ width: '40px', height: '20px', cursor: 'pointer' }}
                />
                <label className="form-check-label fw-medium text-dark" htmlFor="isActiveSwitch" style={{ cursor: 'pointer' }}>
                  {formData.isActive ? 'Категорія активна' : 'Категорія прихована'}
                </label>
              </div>

            </form>
          </div>

          <div className="modal-footer border-top-0 px-4 pb-4 pt-2">
            <button type="button" className="btn btn-light text-secondary rounded-pill px-4" onClick={onClose}>Скасувати</button>
            <button type="submit" form="categoryForm" className="btn btn-primary rounded-pill px-4">
              {initialData ? 'Зберегти зміни' : '+ Створити'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}