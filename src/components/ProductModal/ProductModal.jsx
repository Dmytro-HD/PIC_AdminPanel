import { useState, useEffect } from 'react';

export default function ProductModal({ isOpen, onClose, onSave, initialData }) {
  const [formData, setFormData] = useState({
    Name: '', NameUkr: '', Category: '', Image: '', Volume: '', Barcode: '', Article: ''
  });

  // Заповнюємо форму, якщо передали initialData (режим редагування)
  useEffect(() => {
    if (initialData) {
      setFormData({
        Name: initialData.Name || '',
        NameUkr: initialData.NameUkr || '',
        Category: initialData.Category || '',
        Image: initialData.Image || '',
        Volume: initialData.Volume || '',
        Barcode: initialData.Barcode || '',
        Article: initialData.Article || ''
      });
    } else {
      // Очищаємо форму для створення нового
      setFormData({ Name: '', NameUkr: '', Category: '', Image: '', Volume: '', Barcode: '', Article: '' });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'Barcode') {
      setFormData({ ...formData, [name]: value.replace(/\D/g, '') });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (formData.Barcode && formData.Barcode.length !== 13) return alert("Штрих-код має містити рівно 13 цифр!");
    if (!formData.Name || !formData.Image) return alert("Заповніть обов'язкові поля: Назва та Фото!");
    
    // Передаємо дані назад в менеджер (якщо initialData є, передаємо і його _id)
    onSave(initialData ? initialData._id : null, formData);
  };

  return (
    <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div className="modal-content shadow">
          
          <div className="modal-header bg-primary text-white">
            <h5 className="modal-title">{initialData ? `Редагування: ${initialData.Name}` : 'Додати новий товар'}</h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>

          <div className="modal-body">
            <form id="productForm" onSubmit={handleSubmit}>
              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label">Оригінальна назва *</label>
                  <input type="text" className="form-control" name="Name" value={formData.Name} onChange={handleChange} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Назва УКР</label>
                  <input type="text" className="form-control" name="NameUkr" value={formData.NameUkr} onChange={handleChange} />
                </div>
              </div>

              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label">Категорія</label>
                  <input type="text" className="form-control" name="Category" value={formData.Category} onChange={handleChange} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Об'єм (л)</label>
                  <input type="number" step="0.01" className="form-control" name="Volume" value={formData.Volume} onChange={handleChange} />
                </div>
              </div>

              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label">Артикул</label>
                  <input type="text" className="form-control" name="Article" value={formData.Article} onChange={handleChange} />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Штрих-код (13 цифр)</label>
                  <input type="text" className={`form-control ${formData.Barcode && formData.Barcode.length !== 13 ? 'is-invalid' : ''}`} name="Barcode" value={formData.Barcode} onChange={handleChange} maxLength={13} />
                  {formData.Barcode && formData.Barcode.length !== 13 && <div className="invalid-feedback">Потрібно 13 цифр</div>}
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label">Посилання на фото (URL) *</label>
                <div className="d-flex gap-3 align-items-center">
                  <input type="text" className="form-control" name="Image" value={formData.Image} onChange={handleChange} required />
                  {formData.Image && (
                    <img src={formData.Image} alt="Прев'ю" className="rounded border" style={{ width: '60px', height: '60px', objectFit: 'contain' }} onError={(e) => { e.target.src = 'https://via.placeholder.com/60?text=Error' }} />
                  )}
                </div>
              </div>
            </form>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Скасувати</button>
            <button type="submit" form="productForm" className="btn btn-success" disabled={formData.Barcode && formData.Barcode.length !== 13}>
              {initialData ? 'Зберегти' : '+ Створити'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}