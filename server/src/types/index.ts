import { Document, Types } from 'mongoose';

// ============================================================
// Common Types
// ============================================================

export interface GeoJSONPoint {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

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

export type Language = 'mr' | 'hi' | 'en';

export type PricingType = 'per_hour' | 'per_acre' | 'per_day' | 'per_trip' | 'negotiable' | 'contact';

export type AvailabilityStatus = 'available' | 'busy' | 'maintenance' | 'seasonal';

export type EquipmentRequestStatus = 'pending' | 'contacted' | 'resolved' | 'closed' | 'reviewed' | 'fulfilled' | 'rejected';

export type AdminRole = 'super_admin' | 'admin';

export type UserRole = 'customer' | 'supplier' | 'admin' | 'super_admin' | 'farmer';

export type DealStatus = 'requested' | 'confirmed' | 'rejected' | 'in_progress' | 'completed' | 'cancelled';

export type LocationType = 'taluka' | 'village';

export interface IBookedDate {
  startDate: Date;
  endDate: Date;
  dealId?: Types.ObjectId;
}

// ============================================================
// Admin
// ============================================================

export interface IAdmin extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  role: AdminRole;
  active: boolean;
  createdBy?: Types.ObjectId | IAdmin | string;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;

  comparePassword(candidatePassword: string): Promise<boolean>;
}

// ============================================================
// Supplier
// ============================================================

export type SupplierVerificationStatus = 'Pending' | 'Verified' | 'Suspended';

export interface ISupplierAddress {
  line1: string;
  line2?: string;
  landmark?: string;
}

export interface ISupplier extends Document {
  _id: Types.ObjectId;
  supplierName: string;
  ownerName: string;
  phone: string;
  email?: string;
  passwordHash?: string;
  whatsappNumber?: string;
  profileImage?: string;
  description?: string;
  address: ISupplierAddress;
  village: Types.ObjectId;
  taluka: Types.ObjectId;
  district: string;
  state: string;
  location: GeoJSONPoint;
  languages: Language[];
  verificationStatus: SupplierVerificationStatus;
  verified: boolean;
  active: boolean;
  images: string[];
  notes?: string;
  lastLogin?: Date;
  profileViews?: number;
  createdAt: Date;
  updatedAt: Date;

  comparePassword(candidatePassword: string): Promise<boolean>;
}

// ============================================================
// Equipment
// ============================================================

export interface ISpecification {
  key: string;
  value: string;
  unit?: string;
}

export interface IEstimatedPrice {
  min?: number;
  max?: number;
  currency: string;
}

export interface IEquipment extends Document {
  _id: Types.ObjectId;
  supplierId: Types.ObjectId;
  name: MultilingualText;
  categoryId: Types.ObjectId;
  brand?: string;
  equipmentModel?: string;
  description: OptionalMultilingualText;
  images: string[];
  specifications: ISpecification[];
  pricingType: PricingType;
  estimatedPrice?: IEstimatedPrice;
  negotiable: boolean;
  availability: AvailabilityStatus;
  keywords: string[];
  bookedDates?: IBookedDate[];
  active: boolean;
  views?: number;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================
// Equipment Category
// ============================================================

export interface IEquipmentCategory extends Document {
  _id: Types.ObjectId;
  name: MultilingualText;
  description?: OptionalMultilingualText;
  slug: string;
  icon?: string;
  image?: string;
  sortOrder: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================
// Location
// ============================================================

export interface ILocation extends Document {
  _id: Types.ObjectId;
  state: string;
  district: string;
  taluka: string;
  talukaName: MultilingualText;
  village?: string;
  villageName?: MultilingualText;
  coordinates?: GeoJSONPoint;
  type: LocationType;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================
// User (Farmer/Customer)
// ============================================================

export interface IUser extends Document {
  _id: Types.ObjectId;
  name?: string;
  phone: string;
  role?: 'customer' | 'farmer';
  preferredLanguage: Language;
  village?: Types.ObjectId;
  taluka?: Types.ObjectId;
  location?: GeoJSONPoint;
  favorites: Types.ObjectId[];
  recentSearches: string[];
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================
// Search Log
// ============================================================

export interface ISearchLog extends Document {
  _id: Types.ObjectId;
  query: string;
  normalizedQuery: string;
  language: Language;
  categoryId?: Types.ObjectId;
  village?: Types.ObjectId;
  taluka?: Types.ObjectId;
  location?: GeoJSONPoint;
  resultsFound: number;
  userId?: Types.ObjectId;
  timestamp: Date;
}

// ============================================================
// Contact Log
// ============================================================

export type ContactType = 'call' | 'whatsapp';
export type ContactSource = 'equipment_detail' | 'equipment_card' | 'supplier_profile';

export interface IContactLog extends Document {
  _id: Types.ObjectId;
  supplierId: Types.ObjectId;
  equipmentId?: Types.ObjectId;
  contactType: ContactType;
  language: Language;
  source?: ContactSource;
  userId?: Types.ObjectId;
  timestamp: Date;
}

// ============================================================
// Equipment Request
// ============================================================

export interface IEquipmentRequest extends Document {
  _id: Types.ObjectId;
  userId?: Types.ObjectId;
  userName?: string;
  userPhone?: string;
  equipmentName: string;
  description?: string;
  village?: Types.ObjectId;
  taluka?: Types.ObjectId;
  location?: GeoJSONPoint;
  status: EquipmentRequestStatus;
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================
// API Types
// ============================================================

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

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

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  pagination?: PaginationMeta;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface IRentalDealTimeline {
  status: DealStatus;
  timestamp: Date;
  updatedBy: string;
  note?: string;
}

export interface IRentalDeal extends Document {
  _id: Types.ObjectId;
  equipmentId: Types.ObjectId;
  supplierId: Types.ObjectId;
  farmerName: string;
  farmerPhone: string;
  farmerVillage?: Types.ObjectId;
  farmerTaluka?: Types.ObjectId;
  startDate: Date;
  endDate: Date;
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
  timeline: IRentalDealTimeline[];
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================
// Notification
// ============================================================

export type NotificationRecipient = 'supplier' | 'farmer' | 'admin';
export type NotificationType =
  | 'deal_requested'
  | 'deal_confirmed'
  | 'deal_rejected'
  | 'deal_completed'
  | 'deal_cancelled'
  | 'system';

export interface INotification extends Document {
  _id: Types.ObjectId;
  recipientRole: NotificationRecipient;
  recipientSupplierId?: Types.ObjectId;
  recipientAdminId?: Types.ObjectId;
  recipientPhone?: string;
  title: MultilingualText;
  message: MultilingualText;
  type: NotificationType;
  referenceId?: Types.ObjectId;
  read: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface JwtPayload {
  id: string;
  role: UserRole | string;
  type: 'access' | 'refresh';
}

// ============================================================
// Transaction (Enhanced Rental Flow)
// ============================================================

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

export interface IEquipmentSnapshot {
  equipmentId: Types.ObjectId;
  name: MultilingualText;
  brand?: string;
  equipmentModel?: string;
  categoryName?: string;
  pricingType?: string;
  images: string[];
  specifications?: Record<string, any>;
}

export interface ISupplierSnapshot {
  supplierId: Types.ObjectId;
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

export interface IFarmerSnapshot {
  farmerId: Types.ObjectId;
  name: string;
  phone: string;
  village?: string;
  taluka?: string;
}

export interface IRentalDetails {
  startDate: Date;
  endDate: Date;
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

export interface ITransactionLocation {
  villageName?: string;
  talukaName?: string;
  district?: string;
  state?: string;
  coordinates?: {
    type: 'Point';
    coordinates: [number, number];
  };
}

export interface IConfirmationStatus {
  farmerConfirmed: boolean;
  supplierConfirmed: boolean;
  farmerConfirmedAt?: Date;
  supplierConfirmedAt?: Date;
}

export interface ITransactionTimeline {
  status: TransactionStatus;
  timestamp: Date;
  updatedBy: string;
  role?: 'farmer' | 'customer' | 'supplier' | 'admin' | 'system';
  note?: string;
}

export interface ITransaction extends Document {
  _id: Types.ObjectId;
  transactionNumber?: string;
  farmerId: Types.ObjectId;
  supplierId: Types.ObjectId;
  equipmentId: Types.ObjectId;
  equipmentSnapshot: IEquipmentSnapshot;
  supplierSnapshot: ISupplierSnapshot;
  farmerSnapshot: IFarmerSnapshot;
  rentalDetails: IRentalDetails;
  location?: ITransactionLocation;
  status: TransactionStatus;
  confirmationStatus: IConfirmationStatus;
  cancellationReason?: string;
  cancelledBy?: 'farmer' | 'customer' | 'supplier' | 'admin';
  cancelledAt?: Date;
  rejectionReason?: string;
  disputeReason?: string;
  timeline: ITransactionTimeline[];
  createdAt: Date;
  updatedAt: Date;
}
