import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const pages = {
  '/': 'Дашборд', '/login': 'Вхід', '/products': 'Товари', '/categories': 'Категорії',
  '/networks': 'Магазини', '/network-products': 'Асортимент', '/users': 'Користувачі',
  '/app-releases': 'Оновлення Android',
};

export default function PageTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = `${pages[pathname.replace(/\/$/, '') || '/'] || 'Адмінпанель'} — Retail Net`;
  }, [pathname]);
  return null;
}
