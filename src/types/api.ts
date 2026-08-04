// --- Modelos de Entidades ---

// Representa un sitio de Foursquare o Google
export interface Site {
  _id: string;
  nombre?: string;
  municipio?: string;
  departamento?: string;
  categoria?: string;
  // Foursquare-specific
  rating?: number;
  // Google-specific
  puntuacion?: number;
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
  comment?: string;
  date?: string;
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
  latitude: number;
  longitude: number;
  //weight: number;
}

export interface HeatmapResponse {
  total: number;
  points: HeatmapPoint[];
}

// Respuesta de /categorias y /municipios
export interface NameListResponse {
  total: number;
  nombres: string[];
}
