import { DesignTier } from './enums';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string | null;
}

export interface CreateOrderRequest {
  design_tier: DesignTier;
  print_collection: string;
  finish: string;
  size_tier: string;
  sheet_count: number;
  drive_link: string;
}

export interface RevisionRequest {
  message: string;
}
