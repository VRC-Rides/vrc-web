export interface VehiclePublic {
  id: string;
  active?: boolean;
  is_active?: boolean;
  city?: string | null;
  state?: string | null;
  created_at?: string;
  name?: string;
  category?: string;
  capacity?: number;
}

export interface VehicleCardVM {
  id: string;
  title: string;
  location: string;
  priceText: string;
  tags: string[];
}
