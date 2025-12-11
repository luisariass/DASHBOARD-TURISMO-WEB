import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.heat';
import { LatLngExpression } from 'leaflet';

// Declaramos 'heatLayer' para que TypeScript lo reconozca
declare const L: any;

interface HeatmapProps {
  points: { lat: number; lng: number; weight: number }[];
}

const Heatmap: React.FC<HeatmapProps> = ({ points }) => {
  const mapRef = useRef<any>(null);

  useEffect(() => {
    if (mapRef.current && points.length > 0) {
      const map = mapRef.current;
      
      // Preparamos los datos para leaflet.heat: [lat, lng, intensity]
      const heatPoints: [number, number, number][] = points.map(p => [p.lat, p.lng, p.weight]);

      // Añadimos la capa de calor al mapa
      L.heatLayer(heatPoints, {
        radius: 25,
        blur: 15,
        maxZoom: 18,
      }).addTo(map);

      // Centramos el mapa en el primer punto como ejemplo
      map.setView([points[0].lat, points[0].lng], 10);
    }
  }, [points]);

  return (
    <MapContainer
      center={[6.244, -75.581]} // Coordenadas por defecto (ej. Medellín)
      zoom={6}
      style={{ height: '400px', width: '100%', borderRadius: '12px' }}
      whenCreated={mapInstance => { mapRef.current = mapInstance; }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
    </MapContainer>
  );
};

export default Heatmap;