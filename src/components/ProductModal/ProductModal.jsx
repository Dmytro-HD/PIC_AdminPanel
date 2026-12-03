import { logger } from '../../utils/logger';
import { useState, useEffect } from 'react';
import { fetchApi } from '../../utils/api';
import { toast } from '../../context/ToastContext';

export default function ProductModal({ isOpen, onClose, onSave, initialData, user }) {
  const currentUser = user || JSON.parse(localStorage.getItem('userData') || '{}');
  const isCompanyRole = currentUser.role === 'company';

  const [formData, setFormData] = useState({
    company: isCompanyRole ? (currentUser.company || '') : '',
    name_en: '',
    name_uk: '', 
    category: '', 
    image: '',
    barcode: '',
    article: '',
    volume: '',
    isActive: true
  });

  const [categories, setCategories] = useState([]);
  const [isLoadingCats, setIsLoadingCats] = useState(false);
  const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatUk, setNewCatUk] = useState('');

  useEffect(() => {
    if (isOpen) {
      const loadCategories = async () => {
        setIsLoadingCats(true);
        try {
          const res = await fetchApi('/categories');
          const data = await res.json();
          setCategories(data.filter(c => c && c.isActive !== false));
        } catch (err) {
          logger.error('operation.failed', { error: err, source: 'ProductModal' });

        } finally {
          setIsLoadingCats(false);
        }
      };
      loadCategories();
    } else {
      setIsAddingNewCategory(false);
      setNewCatEn('');
      setNewCatUk('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      const getCategoryId = (cat) => {
        if (!cat) return '';
        if (typeof cat === 'object' && cat !== null) return cat._id || '';
        return String(cat);
      };

      const getTranslationUk = (trans) => {
        if (!trans) return '';
        if (typeof trans === 'object' && trans !== null) {
          if (typeof trans.get === 'function') return trans.get('uk') || '';
          return trans.uk || '';
        }
        return '';
      };

      const getArticleDefault = (arts) => {
        if (!arts) return '';
        if (typeof arts === 'object' && arts !== null) {
          if (typeof arts.get === 'function') return arts.get('default') || '';
          return arts.default || '';
        }
        return '';
      };

      const volVal = initialData.volume !== undefined && initialData.volume !== null
        ? String(initialData.volume)
        : (initialData.Volume !== undefined && initialData.Volume !== null ? String(initialData.Volume) : '');

      setFormData({
        company: isCompanyRole ? (currentUser.company || '') : (initialData.company || ''),
        name_en: initialData.name_en || initialData.Name || '',
        name_uk: getTranslationUk(initialData.translations) || initialData.NameUkr || '',
        category: getCategoryId(initialData.category),
        image: initialData.image || initialData.Image || '',
        barcode: initialData.barcode || initialData.Barcode || '',
        article: getArticleDefault(initialData.articles) || initialData.Article || '',
        volume: volVal,
        isActive: initialData.isActive !== false
      });
    } else {
      setFormData({ 
        company: isCompanyRole ? (currentUser.company || '') : '', 
        name_en: '', 
        name_uk: '', 
        category: '', 
        image: '', 
        barcode: '', 
        article: '', 
        volume: '', 
        isActive: true 
      });
    }
  }, [initialData, isOpen, isCompanyRole, currentUser.company]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'barcode') {
      setFormData({ ...formData, [name]: value.replace(/\D/g, '') });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleCategoryChange = (e) => {
    const val = e.target.value;
    if (val === 'ADD_NEW') {
      setIsAddingNewCategory(true);
      setFormData({ ...formData, category: '' }); 
    } else {
      setFormData({ ...formData, category: val });
    }
  };

  const handleCreateCategory = async () => {
    if (!newCatEn.trim()) return toast.warning("Оригінальна назва категорії (EN) є обов'язковою!");
    try {
      const res = await fetchApi('/categories', {
        method: 'POST',
        body: JSON.stringify({ 
          name_en: newCatEn.trim(), 
          translations: { uk: newCatUk.trim() }, 
          isActive: true 
        })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Помилка створення категорії');
      }
      
      const createdCat = await res.json();
      
      setCategories([...categories, createdCat]);
      setFormData({ ...formData, category: createdCat._id });
      toast.success("Категорію створено");
      
      setIsAddingNewCategory(false);
      setNewCatEn('');
      setNewCatUk('');
    } catch (err) {
      logger.error('operation.failed', { error: err, source: 'ProductModal' });
      toast.error(err.message);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.barcode || formData.barcode.length !== 13) return toast.warning("Штрих-код є обов'язковим і має містити рівно 13 цифр!");
    if (!formData.name_en.trim() || !formData.company.trim() || !formData.category) return toast.warning("Заповніть обов'язкові поля!");
    
    let parsedVolume = null;
    if (formData.volume !== '' && formData.volume !== null && formData.volume !== undefined) {
      const num = parseFloat(String(formData.volume).replace(',', '.'));
      parsedVolume = isNaN(num) ? null : num;
    }

    const payload = {
      company: formData.company.trim(),
      name_en: formData.name_en.trim(),
      barcode: formData.barcode.trim(),
      image: formData.image.trim(),
      category: formData.category,
      volume: parsedVolume,
      isActive: formData.isActive,
      translations: { uk: formData.name_uk.trim() },
      articles: { default: formData.article.trim() }
    };

    onSave(initialData ? initialData._id : null, payload);
  };

  const isBarcodeInvalid = !formData.barcode || formData.barcode.length !== 13;

  return (
    <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(2px)' }}>
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg rounded-4">
          
          <div className="modal-header border-bottom-0 pb-0 pt-4 px-4">
            <h5 className="modal-title fw-bold text-dark">
              {initialData ? 'Редагування товару' : 'Додати новий товар'}
            </h5>
            <button type="button" className="btn-close shadow-none" onClick={onClose}></button>
          </div>

          <div className="modal-body px-4 pt-3">
            <form id="productForm" onSubmit={handleSubmit}>
              
              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label text-muted small fw-medium mb-1">Компанія (Бренд) *</label>
                  <input 
                    type="text" 
                    className="form-control shadow-none bg-light border-0" 
                    name="company" 
                    value={formData.company} 
                    onChange={handleChange} 
                    required 
                    disabled={isCompanyRole}
                  />
                  {isCompanyRole && (
                    <div className="form-text mt-1 text-primary small" style={{ fontSize: '0.75rem' }}>
                      <i className="bi bi-lock-fill me-1"></i>Товар буде прив'язано до вашої компанії ({currentUser.company})
                    </div>
                  )}
                </div>
                
                <div className="col-md-6">
                  <label className="form-label text-muted small fw-medium mb-1">Категорія *</label>
                  
                  {!isAddingNewCategory ? (
                    <select 
                      className="form-select shadow-none bg-light border-0" 
                      name="category" 
                      value={formData.category} 
                      onChange={handleCategoryChange} 
                      required
                      disabled={isLoadingCats}
                    >
                      <option value="" disabled>
                        {isLoadingCats ? 'Завантаження...' : 'Оберіть категорію...'}
                      </option>
                      
                      {categories.map(cat => (
                        <option key={cat._id} value={cat._id}>
                          {cat.translations?.uk || cat.name_en}
                        </option>
                      ))}

                      {/* Якщо в товарі обрана категорія, якої немає в списку активних */}
                      {formData.category && !categories.some(c => c._id === formData.category) && initialData?.category && (
                        <option value={typeof initialData.category === 'object' ? initialData.category._id : initialData.category}>
                          {typeof initialData.category === 'object' ? (initialData.category.translations?.uk || initialData.category.name_en) : initialData.category}
                        </option>
                      )}
                      
                      <option value="ADD_NEW" className="fw-bold text-primary">
                        + Додати нову категорію...
                      </option>
                    </select>
                  ) : (
                    <div className="bg-white border rounded-3 p-2 shadow-sm position-relative">
                      <div className="d-flex gap-2 mb-2">
                        <input 
                          type="text" 
                          className="form-control form-control-sm shadow-none" 
                          placeholder="Назва (EN) *" 
                          value={newCatEn} 
                          onChange={(e) => setNewCatEn(e.target.value)} 
                          autoFocus
                        />
                        <input 
                          type="text" 
                          className="form-control form-control-sm shadow-none" 
                          placeholder="Укр (опц.)" 
                          value={newCatUk} 
                          onChange={(e) => setNewCatUk(e.target.value)} 
                        />
                      </div>
                      <div className="d-flex justify-content-end gap-2">
                        <button type="button" className="btn btn-sm btn-light text-secondary px-3" onClick={() => setIsAddingNewCategory(false)}>
                          Скасувати
                        </button>
                        <button type="button" className="btn btn-sm btn-primary px-3" onClick={handleCreateCategory} disabled={!newCatEn.trim()}>
                          Зберегти
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label text-muted small fw-medium mb-1">Оригінальна назва (EN) *</label>
                  <input type="text" className="form-control shadow-none bg-light border-0" name="name_en" value={formData.name_en} onChange={handleChange} required />
                </div>
                <div className="col-md-6">
                  <label className="form-label text-muted small fw-medium mb-1">Переклад (UK)</label>
                  <input type="text" className="form-control shadow-none bg-light border-0" name="name_uk" value={formData.name_uk} onChange={handleChange} />
                </div>
              </div>

              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label text-muted small fw-medium mb-1">Артикул</label>
                  <input type="text" className="form-control shadow-none bg-light border-0" name="article" value={formData.article} onChange={handleChange} />
                </div>
                <div className="col-md-6">
                  <label className="form-label text-muted small fw-medium mb-1">Штрих-код (13 цифр) *</label>
                  <input type="text" className={`form-control shadow-none bg-light border-0 ${isBarcodeInvalid ? 'is-invalid' : ''}`} name="barcode" value={formData.barcode} onChange={handleChange} maxLength={13} required />
                  {isBarcodeInvalid && <div className="invalid-feedback">Потрібно 13 цифр</div>}
                </div>
              </div>

              <div className="row mb-3">
                <div className="col-md-6">
                  <label className="form-label text-muted small fw-medium mb-1">Об'єм / Вага (в літрах або кг)</label>
                  <input type="text" className="form-control shadow-none bg-light border-0" name="volume" value={formData.volume} onChange={handleChange} placeholder="Напр. 0.5" />
                </div>
              </div>

              <div className="row mb-3">
                <div className="col-12">
                  <div className="form-check form-switch bg-light rounded p-3 border d-flex align-items-center justify-content-between">
                    <label className="form-check-label fw-semibold text-dark mb-0 me-3" htmlFor="isActiveSwitch" style={{ cursor: 'pointer' }}>
                      Активний товар (відображається в мобільному додатку)
                    </label>
                    <input 
                      className="form-check-input ms-0 fs-5" 
                      type="checkbox" 
                      role="switch" 
                      id="isActiveSwitch" 
                      name="isActive" 
                      checked={formData.isActive} 
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })} 
                      style={{ cursor: 'pointer' }}
                    />
                  </div>
                </div>
              </div>

              <div className="mb-2">
                <label className="form-label text-muted small fw-medium mb-1">Посилання на фото (URL)</label>
                <div className="d-flex gap-3 align-items-center">
                  <input type="text" className="form-control shadow-none bg-light border-0" name="image" value={formData.image} onChange={handleChange} />
                  {formData.image && (
                    <div className="bg-light rounded p-1 border" style={{ width: '50px', height: '50px', flexShrink: 0 }}>
                      <img src={formData.image} alt="Прев'ю" style={{ width: '100%', height: '100%', objectFit: 'contain' }} onError={(e) => { e.target.style.display = 'none' }} />
                    </div>
                  )}
                </div>
              </div>

            </form>
          </div>

          <div className="modal-footer border-top-0 px-4 pb-4 pt-2">
            <button type="button" className="btn btn-light text-secondary rounded-pill px-4" onClick={onClose}>Скасувати</button>
            <button type="submit" form="productForm" className="btn btn-primary rounded-pill px-4" disabled={isBarcodeInvalid || isAddingNewCategory}>
              {initialData ? 'Зберегти зміни' : '+ Створити товар'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
