import { useState } from 'react';
import Header from './components/Header/Header';
import ProductsManager from './components/ProductsManager/ProductsManager';
import NetworksManager from './components/NetworksManager/NetworksManager';
import NetworkProductsManager from './components/NetworkProductsManager/NetworkProductsManager';
import './App.css';
import 'bootstrap/dist/css/bootstrap.min.css';

const API_URL = 'https://my-pic-api.onrender.com/api';

function App() {
  const [activeTab, setActiveTab] = useState('products');

  const renderContent = () => {
    switch (activeTab) {
      case 'products':
        return <ProductsManager apiUrl={API_URL} />;
      case 'networks':
        return <NetworksManager apiUrl={API_URL} />;
      case 'links':
        return <NetworkProductsManager apiUrl={API_URL} />;
      default:
        return <ProductsManager apiUrl={API_URL} />;
    }
  };

  return (
    <div className="app-container">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;