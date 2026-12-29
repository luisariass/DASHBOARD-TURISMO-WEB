import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import {
  DashboardShell,
  DepartmentRoute,
  DepartmentIndexRedirect,
  LegacyMunicipioRedirect,
  ResumenRoute,
  MapaRoute,
  DatosRoute,
  HomePage,
  NotFoundPage,
} from '@/pages/DashboardPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardShell />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/:departamento" element={<DepartmentRoute />}>
            <Route index element={<DepartmentIndexRedirect />} />
            <Route path="resumen" element={<ResumenRoute />} />
            <Route path="mapa" element={<MapaRoute />} />
            <Route path="mapa/:municipio" element={<MapaRoute />} />
            <Route path="datos" element={<DatosRoute />} />
            <Route path=":legacyMunicipio" element={<LegacyMunicipioRedirect />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
