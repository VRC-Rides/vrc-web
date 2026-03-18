export interface VehicleImageVM {
  id: number;
  url: string | null;
  position?: number;
}

export interface VehiclePublic {
  id: string | number;
  active?: boolean;
  is_active?: boolean;
  city?: string | null;
  state?: string | null;
  created_at?: string;
  name?: string;
  category?: string;
  capacity?: number;
  registration_number?: string;
  organization?: number | null;
  images?: VehicleImageVM[];
}

export interface VehicleCreatePayload {
  organization: number;
  name: string;
  category: string;
  city: string;
  state: string;
  registration_number: string;
  capacity: number;
  is_active?: boolean;
}

export interface VehicleCardVM {
  id: string;
  title: string;
  location: string;
  priceText: string;
  tags: string[];
  imageUrl?: string | null;
}
