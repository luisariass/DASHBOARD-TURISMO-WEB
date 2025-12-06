export type Site = {
  nombre: string;
  categoria?: string;
  departamento: string;
  municipio?: string;
  latitude?: number;
  longitude?: number;
  puntuacion?: number;
};

export type Reviewer = {
  nombre: string;
  municipio?: string;
  departamento: string;
};

export type Tip = {
  user_id?: string;
  user_name?: string;
  user_location?: string;
  municipio?: string;
  departamento: string;
  fecha_actualizacion?: string;
  tip?: string;
};

export type SitesResponse = {
  fuente: string;
  departamento: string;
  total: number;
  sitios: Site[];
};

export type ReviewersResponse = {
  fuente: string;
  departamento: string;
  total: number;
  reseñantes: Reviewer[];
};

export type TipsResponse = {
  fuente: string;
  departamento: string;
  total_tips: number;
  tips: Tip[];
};
