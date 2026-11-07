// --- Modelos de Entidades ---

// Representa un sitio turístico (Foursquare o Google Maps).
// Ambas fuentes retornan el mismo contrato gracias al DTO unificado de la API.
export interface Site {
  _id: string;
  nombre?: string;
  municipio?: string;
  departamento?: string;
  categoria?: string;
  puntuacion?: number; // Campo unificado (antes "rating" en Foursquare)
}

// Representa un reseñante
export interface Reviewer {
  _id: string;
  user_id?: string;
  user_name?: string;
  municipio?: string;
  departamento?: string;
}

// Representa el objeto 'tip' anidado, tal como viene de la BD
export interface TipDetails {
  tip_id: string;
  site_id?: string;
  date?: string;
  reviewed_place?: string;
  reviewed_category?: string | null;
  comment?: string;
  score?: number | null;
}

// Representa un tip expandido de la respuesta de la API
export interface Tip {
  user_name?: string;
  municipio?: string;
  departamento?: string;
  tip: TipDetails; // Objeto anidado
}

// --- Modelos de Respuesta de la API ---

export interface SitesResponse {
  total: number;
  sitios: Site[];
}

export interface ReviewersResponse {
  total: number;
  reseñantes: Reviewer[];
}

export interface TipsResponse {
  total_tips: number;
  tips: Tip[];
}

export interface HeatmapPoint {
  _id?: string;
  nombre?: string;
  categoria?: string;
  puntuacion?: number;
  latitude: number;
  longitude: number;
}

export interface HeatmapResponse {
  total: number;
  points: HeatmapPoint[];
}

// Respuesta de /categorias y /municipios
export interface NameListResponseDto {
  total: number;
  nombres: string[];
}

export type NameListResponse = NameListResponseDto;
