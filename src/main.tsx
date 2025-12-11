import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import App from './App';
import './styles.css';

// Configuración del cliente con estrategia de caché optimizada
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // staleTime: Tiempo que los datos se consideran "frescos".
      // Durante este tiempo, NO se hará una nueva petición a la API.
      staleTime: 1000 * 60 * 5, // 5 minutos

      // gcTime (antes cacheTime): Tiempo que los datos inactivos
      // permanecen en caché antes de ser eliminados (garbage collected).
      gcTime: 1000 * 60 * 30, // 30 minutos

      // refetchOnWindowFocus: No recargar datos cada vez que el usuario
      // vuelve a la pestaña. Muy útil para dashboards.
      refetchOnWindowFocus: false,

      // retry: Número de reintentos si la petición falla.
      retry: 1,
    },
  },
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      {/* Las Devtools te ayudarán a ver el estado del caché */}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </React.StrictMode>
);
