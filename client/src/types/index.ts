// =============================================================================
// KrushiRent — Shared TypeScript types (mirrors server models)
// =============================================================================

export type Language = 'mr' | 'hi' | 'en';

export interface MultilingualText {
  en: string;
  mr: string;
  hi: string;
}

export interface OptionalMultilingualText {
  en?: string;
  mr?: string;
  hi?: string;
}

// ---- Location ---------------------------------------------------------------

export interface GeoPoint {
  type: 'Point';
  coordinates: [number, number]; // [lng, lat]
}

export interface Location {
  _id: string;
  state: string;
  district: string;
  taluka: string;
  talukaName: MultilingualText;
  village?: string;
  villageName?: OptionalMultilingualText;
  type: 'district' | 'taluka' | 'village';
  coordinates: GeoPoint;
  active: boolean;
}

// ---- Category ---------------------------------------------------------------

export interface EquipmentCategory {
  _id: string;
  name: MultilingualText;
  slug: string;
  icon?: string;
  description?: OptionalMultilingualText;
  sortOrder: number;
  active: boolean;
}

// ---- Supplier ---------------------------------------------------------------

export type SupplierVerificationStatus = 'Pending' | 'Verified' | 'Suspended';

export interface Supplier {
  _id: string;
  supplierName: string;
  ownerName: string;
  phone: string;
  whatsappNumber?: string;
  profileImage?: string;
  description?: string;
  address: {
    line1: string;
    line2?: string;
    landmark?: string;
  };
  village?: Location;
  taluka?: Location;
  district: string;
  state: string;
  location: GeoPoint;
  languages: Language[];
  verificationStatus?: SupplierVerificationStatus;
  verified: boolean;
  active: boolean;
  distance?: number; // metres — populated by geo search
  createdAt: string;
  updatedAt: string;
}

// ---- Equipment --------------------------------------------------------------

export type PricingType = 'per_hour' | 'per_acre' | 'per_day' | 'per_trip' | 'negotiable' | 'contact';
export type Availability = 'available' | 'busy' | 'maintenance' | 'seasonal';

export interface Specification {
  key: string;
  value: string;
  unit?: string;
}

export interface Equipment {
  _id: string;
  supplierId: Supplier;
  name: MultilingualText;
  categoryId: EquipmentCategory;
  brand?: string;
  equipmentModel?: string;
  modelNumber?: string;
  description?: OptionalMultilingualText;
  images: string[];
  specifications: Specification[];
  pricingType: PricingType;
  estimatedPrice?: {
    min?: number;
    max?: number;
    currency: string;
  };
  negotiable: boolean;
  availability: Availability;
  keywords: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDashboardData {
  stats: {
    totalSuppliers: number;
    activeSuppliers?: number;
    totalEquipment: number;
    activeEquipment?: number;
    totalUsers: number;
    totalVillages: number;
    totalSearches: number;
    pendingRequests?: number;
  };
  charts?: {
    mostSearchedEquipment: { query: string; count: number }[];
    zeroResultSearches: { query: string; count: number }[];
    searchesByTaluka: { talukaName: string; count: number }[];
    categoryDistribution: { categoryName: string; count: number }[];
  };
  recentSuppliers?: any[];
  recentRequests?: any[];
}

// ---- Equipment Request ------------------------------------------------------

export type RequestStatus = 'pending' | 'contacted' | 'resolved' | 'closed' | 'reviewed' | 'fulfilled' | 'rejected';

export interface EquipmentRequest {
  _id: string;
  equipmentName: string;
  description?: string;
  village?: Location;
  taluka?: Location;
  location?: GeoPoint;
  userName?: string;
  userPhone?: string;
  status: RequestStatus;
  adminNotes?: string;
  createdAt: string;
}

// ---- API Response wrappers --------------------------------------------------

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  withinRadiusCount?: number;
  radius?: number;
  hasLocation?: boolean;
  isExtendedRadius?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  pagination?: PaginationMeta;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

// ---- Search Params ----------------------------------------------------------

export interface SearchParams {
  q?: string;
  category?: string;
  village?: string;
  taluka?: string;
  lat?: number;
  lng?: number;
  radius?: number;
  availability?: Availability;
  pricingType?: PricingType;
  page?: number;
  limit?: number;
  sort?: 'relevance' | 'distance' | 'recent';
}

// ---- Auth -------------------------------------------------------------------

export type UserRole = 'customer' | 'supplier' | 'admin' | 'super_admin';
export type AdminRole = 'super_admin' | 'admin';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole | string;
  active?: boolean;
  createdBy?: { _id: string; name: string; email: string } | string;
  lastLogin?: string;
  createdAt?: string;
}

export interface AuthState {
  admin: AdminUser | null;
  accessToken: string | null;
}

export interface CustomerUser {
  id: string;
  name?: string;
  phone: string;
  preferredLanguage?: string;
  role: 'customer';
}

export interface CustomerAuthState {
  customer: CustomerUser | null;
  accessToken: string | null;
}

// ---- Supplier Auth ----------------------------------------------------------

export interface SupplierUser {
  id: string;
  supplierName: string;
  ownerName: string;
  phone: string;
  whatsappNumber?: string;
  profileImage?: string;
  description?: string;
  village?: Location | string;
  taluka?: Location | string;
  verificationStatus?: SupplierVerificationStatus;
  verified: boolean;
  active?: boolean;
}

export interface SupplierAuthState {
  supplier: SupplierUser | null;
  accessToken: string | null;
}

// ---- Rental Deals & Transactions --------------------------------------------

export type DealStatus = 'requested' | 'confirmed' | 'rejected' | 'in_progress' | 'completed' | 'cancelled';

export interface DealTimelineItem {
  status: DealStatus;
  timestamp: string;
  updatedBy: string;
  note?: string;
}

export interface RentalDeal {
  _id: string;
  equipmentId: Equipment;
  supplierId: Supplier;
  farmerName: string;
  farmerPhone: string;
  farmerVillage?: Location;
  farmerTaluka?: Location;
  startDate: string;
  endDate: string;
  durationHours?: number;
  durationAcres?: number;
  rateType: PricingType;
  agreedRate: number;
  estimatedTotal?: number;
  finalTotal?: number;
  status: DealStatus;
  rejectionReason?: string;
  farmerNotes?: string;
  supplierNotes?: string;
  timeline: DealTimelineItem[];
  createdAt: string;
  updatedAt: string;
}

// ---- Notifications ----------------------------------------------------------

export interface NotificationItem {
  _id: string;
  recipientRole: 'supplier' | 'farmer' | 'admin';
  recipientSupplierId?: string;
  recipientAdminId?: string;
  recipientPhone?: string;
  title: MultilingualText;
  message: MultilingualText;
  type: string;
  referenceId?: string;
  read: boolean;
  createdAt: string;
}

// ---- Transaction (Enhanced Rental Flow) -------------------------------------

export type TransactionStatus =
  | 'REQUESTED'
  | 'NEGOTIATING'
  | 'AGREED'
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED'
  | 'DISPUTED';

export interface EquipmentSnapshot {
  equipmentId: string;
  name: MultilingualText;
  brand?: string;
  equipmentModel?: string;
  categoryName?: string;
  pricingType?: string;
  images: string[];
  specifications?: Record<string, any>;
}

export interface SupplierSnapshot {
  supplierId: string;
  supplierName: string;
  ownerName?: string;
  phone: string;
  whatsappNumber?: string;
  village?: string;
  taluka?: string;
  district?: string;
  verified: boolean;
  profileImage?: string;
}

export interface FarmerSnapshot {
  farmerId: string;
  name: string;
  phone: string;
  village?: string;
  taluka?: string;
}

export interface TransactionRentalDetails {
  startDate: string;
  endDate: string;
  durationHours?: number;
  durationAcres?: number;
  quantity: number;
  rateType: string;
  agreedRate: number;
  estimatedTotal?: number;
  finalTotal?: number;
  farmerNotes?: string;
  supplierNotes?: string;
  negotiationNotes?: string;
}

export interface TransactionConfirmationStatus {
  farmerConfirmed: boolean;
  supplierConfirmed: boolean;
  farmerConfirmedAt?: string;
  supplierConfirmedAt?: string;
}

export interface TransactionTimelineItem {
  status: TransactionStatus;
  timestamp: string;
  updatedBy: string;
  role?: 'farmer' | 'supplier' | 'admin' | 'system';
  note?: string;
}

export interface Transaction {
  _id: string;
  transactionNumber?: string;
  farmerId: string;
  supplierId: string;
  equipmentId: string;
  equipmentSnapshot: EquipmentSnapshot;
  supplierSnapshot: SupplierSnapshot;
  farmerSnapshot: FarmerSnapshot;
  rentalDetails: TransactionRentalDetails;
  location?: {
    villageName?: string;
    talukaName?: string;
    district?: string;
    state?: string;
  };
  status: TransactionStatus;
  confirmationStatus: TransactionConfirmationStatus;
  cancellationReason?: string;
  cancelledBy?: string;
  cancelledAt?: string;
  rejectionReason?: string;
  disputeReason?: string;
  timeline: TransactionTimelineItem[];
  createdAt: string;
  updatedAt: string;
}


