import { useState, useEffect } from 'react';
import NetworkModal from '../NetworkModal/NetworkModal';

export default function NetworksManager({ apiUrl }) {
  const [networks, setNetworks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Стан для модального вікна
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentNetwork, setCurrentNetwork] = useState(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/networks`);
      setNetworks(await res.json());
    } catch (err) { alert("Помилка завантаження мереж"); }
    setIsLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const openAddModal = () => {
    setCurrentNetwork(null);
    setIsModalOpen(true);
  };

  const openEditModal = (network) => {
    setCurrentNetwork(network);
    setIsModalOpen(true);
  };

  const handleSaveNetwork = async (id, networkData) => {
    try {
      const method = id ? 'PUT' : 'POST';
      const url = id ? `${apiUrl}/networks/${id}` : `${apiUrl}/networks`;

      const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(networkData)
      });

      if (!res.ok) throw new Error("Помилка збереження мережі");

      setIsModalOpen(false);
      fetchData();
    } catch (err) { alert(err.message); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Дійсно видалити цю мережу? Це також відкріпить усі товари від неї!")) return;
    try {
      await fetch(`${apiUrl}/networks/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (err) { alert("Помилка видалення"); }
  };

  if (isLoading && networks.length === 0) return <div className="text-center mt-5"><div className="spinner-border text-dark" role="status"></div></div>;

  return (
    <div className="container-fluid mb-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>База мереж та адрес</h2>
        <div>
          <button className="btn btn-outline-secondary me-2" onClick={fetchData}>Оновити</button>
          <button className="btn btn-primary" onClick={openAddModal}>+ Додати мережу</button>
        </div>
      </div>

      <NetworkModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSaveNetwork} 
        initialData={currentNetwork} 
      />

      <div className="table-responsive shadow-sm rounded">
        <table className="table table-hover table-bordered align-middle bg-white mb-0" style={{ tableLayout: 'fixed' }}>
          <thead className="table-light">
            <tr>
              <th style={{ width: '40%' }}>Назва</th>
              <th style={{ width: '45%' }}>Адреса</th>
              <th style={{ width: '15%' }} className="text-center">Дії</th>
            </tr>
          </thead>
          <tbody>
            {networks.map(n => (
              <tr key={n._id}>
                <td className="text-wrap text-break"><strong>{n.name}</strong></td>
                <td className="text-wrap text-break">{n.address || <span className="text-muted">Не вказано</span>}</td>
                <td className="text-center">
                  <div className="d-flex justify-content-center gap-2">
                    <button className="btn btn-sm btn-outline-primary" onClick={() => openEditModal(n)}>Ред.</button>
                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(n._id)}>Вид.</button>
                  </div>
                </td>
              </tr>
            ))}
            {networks.length === 0 && !isLoading && (
              <tr>
                <td colSpan="3" className="text-center p-4 text-muted">Мереж ще не додано</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}