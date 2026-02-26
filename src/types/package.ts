export interface Package {
  id: string;
  name: string;
  description?: string;
  duration_minutes?: number;
  base_price: string;
  is_active: boolean;
  created_at?: string;
}
