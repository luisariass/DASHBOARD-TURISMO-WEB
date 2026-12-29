import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.heat';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { getDepartmentGeo, CARIBE_BOUNDS } from '@/data/departments';
import { HeatmapPoint } from '@/types/api';

// Leaflet global con plugins (heatLayer y markerClusterGroup)
declare const L: any;

interface HeatmapProps {
  points: HeatmapPoint[];
  departamento?: string;
  municipio?: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function createMarkerIcon(puntuacion?: number | null) {
  const isGood = (puntuacion ?? 0) >= 8.0;
  const badgeClass = isGood ? 'pin-accent' : 'pin-teal';

  return L.divIcon({
    className: 'custom-map-icon',
    html: `
      <div class="map-pin-pill ${badgeClass}">
        <svg aria-hidden="true" focusable="false" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        ${puntuacion != null ? `<span>${puntuacion.toFixed(1)}</span>` : ''}
      </div>
    `,
    iconSize: [36, 26],
    iconAnchor: [18, 26],
    popupAnchor: [0, -26],
  });
}

/**
 * Controlador de capas del mapa:
 * 1. Encuadre automático (fitBounds) por departamento o municipio.
 * 2. Capa de calor (Heatmap).
 * 3. Capa de clústeres y marcadores interactivos con popups de información.
 */
function MapLayers({
  points,
  departamento,
  municipio,
  showHeat,
  showMarkers,
}: HeatmapProps & { showHeat: boolean; showMarkers: boolean }) {
  const map = useMap();
  const heatLayerRef = useRef<any>(null);
  const clusterLayerRef = useRef<any>(null);

  // 1) Encuadre dinámico y restricción en cascada (Departamento -> Municipio)
  useEffect(() => {
    // A) CASO: Municipio seleccionado y con puntos
    if (municipio && points.length > 0) {
      const validCoords = points
        .filter((p) => p.latitude && p.longitude)
        .map((p) => [p.latitude, p.longitude] as [number, number]);

      if (validCoords.length > 0) {
        const munBounds = L.latLngBounds(validCoords);

        // Si los puntos están muy juntos (o es un único punto), aseguramos un margen adecuado
        // para que no quede bloqueado en un punto microscópico
        const southWest = munBounds.getSouthWest();
        const northEast = munBounds.getNorthEast();
        const latDiff = Math.abs(northEast.lat - southWest.lat);
        const lngDiff = Math.abs(northEast.lng - southWest.lng);

        const safeBounds =
          latDiff < 0.04 || lngDiff < 0.04
            ? munBounds.pad(0.8)
            : munBounds.pad(0.3);

        // 🔒 Bloqueo estricto al área del municipio:
        map.setMinZoom(11);
        map.setMaxBounds(safeBounds);
        map.fitBounds(munBounds, { padding: [50, 50], maxZoom: 15 });
        return;
      }
    }

    // B) CASO: Nivel Departamento (o vista regional Caribe si no hay departamento)
    const geo = getDepartmentGeo(departamento);
    const targetBounds = geo ? geo.bounds : CARIBE_BOUNDS;
    const depBounds = L.latLngBounds(targetBounds).pad(0.12);

    // 🔒 Bloqueo al departamento:
    map.setMinZoom(7);
    map.setMaxBounds(depBounds);
    map.fitBounds(targetBounds, { padding: [24, 24] });
  }, [map, departamento, municipio, points]);

  // 2) Capa de calor
  useEffect(() => {
    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
      heatLayerRef.current = null;
    }

    if (showHeat && points.length > 0) {
      const heatPoints: [number, number, number][] = points
        .filter((p) => p.latitude && p.longitude)
        .map((p) => [p.latitude, p.longitude, 0.8]);

      heatLayerRef.current = L.heatLayer(heatPoints, {
        radius: 26,
        blur: 18,
        maxZoom: 15,
        minOpacity: 0.3,
        gradient: {
          0.2: '#22c55e',
          0.45: '#eab308',
          0.7: '#f97316',
          1.0: '#ef4444',
        },
      }).addTo(map);
    }

    return () => {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
    };
  }, [map, points, showHeat]);

  // 3) Capa de Clústeres y Marcadores con Popups interactivos
  useEffect(() => {
    if (clusterLayerRef.current) {
      map.removeLayer(clusterLayerRef.current);
      clusterLayerRef.current = null;
    }

    if (showMarkers && points.length > 0) {
      const clusterGroup = L.markerClusterGroup({
        chunkedLoading: true,
        maxClusterRadius: 45,
        showCoverageOnHover: false,
        spiderfyOnMaxZoom: true,
        iconCreateFunction: (cluster: any) => {
          const count = cluster.getChildCount();
          const sizeClass =
            count < 10
              ? 'marker-cluster-small'
              : count < 100
                ? 'marker-cluster-medium'
                : 'marker-cluster-large';
          return L.divIcon({
            html: `<div aria-label="${count} sitios agrupados, presiona para acercar"><span aria-hidden="true">${count}</span></div>`,
            className: `marker-cluster ${sizeClass}`,
            iconSize: L.point(40, 40),
          });
        },
      });

      points.forEach((p) => {
        if (!p.latitude || !p.longitude) return;

        const markerLabel = p.nombre || 'Sitio turístico';
        const icon = createMarkerIcon(p.puntuacion);
        const marker = L.marker([p.latitude, p.longitude], {
          icon,
          alt: markerLabel,
          title: markerLabel,
        });

        const nombreSafe = escapeHtml(markerLabel);
        const catSafe = p.categoria ? escapeHtml(p.categoria) : null;
        const scoreFormatted =
          p.puntuacion != null ? p.puntuacion.toFixed(1) : null;

        marker.bindPopup(`
          <div class="map-popup-content">
            <div class="map-popup-header">
              <h3 class="map-popup-name">${nombreSafe}</h3>
              ${
                scoreFormatted
                  ? `<span class="map-popup-score">⭐ ${scoreFormatted}</span>`
                  : ''
              }
            </div>
            ${catSafe ? `<div class="map-popup-category">${catSafe}</div>` : ''}
            <div class="map-popup-footer">
              <span class="map-popup-source">Foursquare</span>
              <span class="map-popup-geo">${p.latitude.toFixed(3)}, ${p.longitude.toFixed(3)}</span>
            </div>
          </div>
        `);

        clusterGroup.addLayer(marker);
      });

      clusterGroup.addTo(map);
      clusterLayerRef.current = clusterGroup;
    }

    return () => {
      if (clusterLayerRef.current) {
        map.removeLayer(clusterLayerRef.current);
        clusterLayerRef.current = null;
      }
    };
  }, [map, points, showMarkers]);

  return null;
}

const Heatmap: React.FC<HeatmapProps> = ({
  points,
  departamento,
  municipio,
}) => {
  const [showHeat, setShowHeat] = useState(true);
  const [showMarkers, setShowMarkers] = useState(true);

  const geo = getDepartmentGeo(departamento);
  const initialCenter = geo?.center ?? [10.0, -74.5];

  const regionLabel = `Mapa de densidad y sitios turísticos de ${
    municipio ? `${municipio}, ${departamento ?? ''}` : departamento ?? 'la región Caribe'
  }`;

  return (
    <div className="map-wrapper" role="region" aria-label={regionLabel}>
      {/* Barra de controles visuales sobre el mapa */}
      <div className="map-view-controls" role="group" aria-label="Capas del mapa">
        <button
          type="button"
          className={`map-view-btn ${showMarkers ? 'active' : ''}`}
          aria-pressed={showMarkers}
          onClick={() => setShowMarkers((v) => !v)}
          title="Ver marcadores y clústeres interactivos de sitios"
        >
          <span className="dot teal" aria-hidden="true" /> Marcadores ({points.length})
        </button>
        <button
          type="button"
          className={`map-view-btn ${showHeat ? 'active' : ''}`}
          aria-pressed={showHeat}
          onClick={() => setShowHeat((v) => !v)}
          title="Ver mapa de calor de densidad"
        >
          <span className="dot orange" aria-hidden="true" /> Mapa de calor
        </button>
      </div>

      <MapContainer
        center={initialCenter as [number, number]}
        zoom={8}
        minZoom={7}
        maxBoundsViscosity={1.0}
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
          attribution='Esri ArcGIS World Street Map'
        />
        <MapLayers
          points={points}
          departamento={departamento}
          municipio={municipio}
          showHeat={showHeat}
          showMarkers={showMarkers}
        />
      </MapContainer>
    </div>
  );
};

export default Heatmap;
