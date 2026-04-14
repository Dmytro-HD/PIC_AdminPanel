import { useState, useEffect } from 'react';
import ProductModal from '../ProductModal/ProductModal';

export default function ProductsManager({ apiUrl }) {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState('Всі');

  // Стан для модального вікна
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null); // null = додавання, object = редагування

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/products`);
      setProducts(await res.json());
    } catch (err) { alert("Помилка завантаження товарів"); }
    setIsLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const openAddModal = () => {
    setCurrentProduct(null);
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setCurrentProduct(product);
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (id, productData) => {
    try {
      const method = id ? 'PUT' : 'POST';
      const url = id ? `${apiUrl}/products/${id}` : `${apiUrl}/products`;

      const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productData)
      });
      
      if (!res.ok) throw new Error("Помилка збереження");
      
      setIsModalOpen(false);
      fetchData();
    } catch (err) { alert(err.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Дійсно видалити цей товар?")) return;
    try {
      await fetch(`${apiUrl}/products/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (err) { alert("Помилка видалення"); }
  };

  const uniqueCategories = ['Всі', ...new Set(products.map(p => p.Category || 'Не визначено').filter(Boolean))];
  const displayedProducts = filterCategory === 'Всі' ? products : products.filter(p => (p.Category || 'Не визначено') === filterCategory);

  if (isLoading && products.length === 0) return <div className="text-center mt-5"><div className="spinner-border text-primary" role="status"></div></div>;

  return (
    <div className="container-fluid mb-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>База товарів</h2>
        <div>
          <button className="btn btn-outline-secondary me-2" onClick={fetchData}>Оновити</button>
          <button className="btn btn-primary" onClick={openAddModal}>+ Додати товар</button>
        </div>
      </div>

      <ProductModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSaveProduct} 
        initialData={currentProduct} 
      />

      <div className="table-responsive shadow-sm rounded">
        <table className="table table-hover table-bordered align-middle bg-white mb-0" style={{ tableLayout: 'fixed' }}>
          <thead className="table-light">
            <tr>
              <th style={{ width: '10%' }}>Фото</th>
              <th style={{ width: '30%' }}>Назва</th>
              <th style={{ width: '20%' }}>Артикул / Код</th>
              <th style={{ width: '20%' }}>
                <div className="d-flex flex-column">
                  <span>Категорія</span>
                  <select className="form-select form-select-sm mt-1" value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
                    {uniqueCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
              </th>
              <th style={{ width: '8%' }}>Об'єм</th>
              <th style={{ width: '12%' }} className="text-center">Дії</th>
            </tr>
          </thead>
          <tbody>
            {displayedProducts.map(p => (
              <tr key={p._id}>
                <td className="text-center">
                  {p.Image ? <img src={p.Image} alt="product" className="rounded" style={{ width: '50px', height: '50px', objectFit: 'contain' }} /> : <span className="text-muted small">Немає</span>}
                </td>
                <td className="text-wrap text-break">
                  <strong>{p.Name}</strong><br/>
                  {p.NameUkr && <small className="text-muted">{p.NameUkr}</small>}
                </td>
                <td>
                  <small><strong>Арт:</strong> {p.Article || '-'}</small><br/>
                  <small><strong>Код:</strong> {p.Barcode || '-'}</small>
                </td>
                <td><span className="badge bg-info text-dark text-wrap">{p.Category || 'Не визначено'}</span></td>
                <td>{p.Volume ? `${p.Volume} л` : '-'}</td>
                <td className="text-center">
                  <div className="d-flex flex-column gap-1">
                    <button className="btn btn-sm btn-outline-primary" onClick={() => openEditModal(p)}>Ред.</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(p._id)}>Вид.</button>
                  </div>
                </td>
              </tr>
            ))}
            {displayedProducts.length === 0 && (
              <tr><td colSpan="6" className="text-center p-4 text-muted">Товарів не знайдено</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}