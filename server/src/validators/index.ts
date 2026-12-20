import { z } from 'zod';

const multilingualSchema = z.object({
  en: z.string().min(1, 'English text is required'),
  mr: z.string().min(1, 'Marathi text is required'),
  hi: z.string().min(1, 'Hindi text is required'),
});

const optionalMultilingualSchema = z.object({
  en: z.string().optional(),
  mr: z.string().optional(),
  hi: z.string().optional(),
});

const geoJsonSchema = z.object({
  type: z.literal('Point'),
  coordinates: z.tuple([
    z.number().min(-180).max(180), // Longitude
    z.number().min(-90).max(90)    // Latitude
  ]),
});

// Auth
export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  })
});

export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required'),
  }),
});

export const sendOtpSchema = z.object({
  body: z.object({
    phone: z
      .string()
      .regex(/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number')
      .refine((val) => !/^(\d)\1{9}$/.test(val), 'Please provide a real mobile number'),
    purpose: z.enum(['supplier_register', 'farmer_request']).default('supplier_register'),
  }),
});

export const verifyOtpSchema = z.object({
  body: z.object({
    phone: z.string().regex(/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number'),
    code: z.string().regex(/^\d{6}$/, 'OTP must be a 6-digit code'),
    purpose: z.enum(['supplier_register', 'farmer_request']).default('supplier_register'),
  }),
});

const indianMobileSchema = z
  .string()
  .regex(/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number')
  .refine((val) => !/^(\d)\1{9}$/.test(val), 'Please provide a real mobile number');

export const customerLoginSchema = z.object({
  body: z.object({
    phone: indianMobileSchema,
    name: z.string().max(100).optional(),
    preferredLanguage: z.enum(['mr', 'hi', 'en']).optional(),
  })
});

// Equipment
export const createEquipmentSchema = z.object({
  body: z.object({
    supplierId: z.string().min(1, 'Supplier ID is required'),
    categoryId: z.string().min(1, 'Category ID is required'),
    name: multilingualSchema,
    brand: z.string().optional(),
    equipmentModel: z.string().optional(),
    description: optionalMultilingualSchema.optional(),
    images: z.array(z.string()).optional(),
    specifications: z.array(
      z.object({
        key: z.string(),
        value: z.string(),
        unit: z.string().optional(),
      })
    ).optional(),
    pricingType: z.enum(['per_hour', 'per_acre', 'per_day', 'per_trip', 'negotiable', 'contact']),
    estimatedPrice: z.object({
      min: z.number().min(0).optional(),
      max: z.number().min(0).optional(),
      currency: z.string().default('INR'),
    }).optional(),
    negotiable: z.boolean().optional(),
    availability: z.enum(['available', 'busy', 'maintenance', 'seasonal']).optional(),
    keywords: z.array(z.string()).optional(),
  })
});

// Supplier
export const createSupplierSchema = z.object({
  body: z.object({
    supplierName: z.string().min(1, 'Supplier name is required'),
    ownerName: z.string().min(1, 'Owner name is required'),
    phone: indianMobileSchema,
    whatsappNumber: indianMobileSchema.optional(),
    address: z.object({
      line1: z.string().min(1, 'Address line 1 is required'),
      line2: z.string().optional(),
      landmark: z.string().optional(),
    }),
    village: z.string().min(1, 'Village ID is required'),
    taluka: z.string().min(1, 'Taluka ID is required'),
    location: geoJsonSchema,
    languages: z.array(z.enum(['mr', 'hi', 'en'])).optional(),
    verified: z.boolean().optional(),
  })
});

// Equipment Request
export const createEquipmentRequestSchema = z.object({
  body: z.object({
    equipmentName: z.string().min(1, 'Equipment name is required'),
    description: z.string().optional(),
    village: z.string().optional().nullable(),
    taluka: z.string().optional().nullable(),
    location: geoJsonSchema.optional().nullable(),
    userName: z.string().optional(),
    userPhone: indianMobileSchema
      .or(z.literal(''))
      .optional()
      .nullable(),
    website: z.string().optional(), // Honeypot field for bot detection
    captchaToken: z.string().optional(),
  }),
});

export const searchLogSchema = z.object({
  body: z.object({
    query: z.string().min(1),
    language: z.enum(['mr', 'hi', 'en']),
    categoryId: z.string().optional(),
    village: z.string().optional(),
    taluka: z.string().optional(),
    location: geoJsonSchema.optional(),
    resultsFound: z.number().min(0)
  })
});

// Category
export const createCategorySchema = z.object({
  body: z.object({
    name: multilingualSchema,
    icon: z.string().min(1, 'Category icon is required'),
    slug: z.string().optional(),
    description: optionalMultilingualSchema.optional(),
    order: z.number().optional(),
    active: z.boolean().optional(),
  }),
});

export const updateCategorySchema = z.object({
  body: z.object({
    name: multilingualSchema.partial().optional(),
    icon: z.string().optional(),
    slug: z.string().optional(),
    description: optionalMultilingualSchema.optional(),
    order: z.number().optional(),
    active: z.boolean().optional(),
  }),
});

// Supplier Auth
export const supplierLoginSchema = z.object({
  body: z.object({
    phone: z.string().regex(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit mobile number'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }),
});

export const supplierRegisterSchema = z.object({
  body: z.object({
    supplierName: z.string().min(1, 'Supplier/Business name is required'),
    ownerName: z.string().min(1, 'Owner name is required'),
    phone: z.string().regex(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit mobile number'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    whatsappNumber: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian mobile number').optional(),
    village: z.string().min(1, 'Village ID is required'),
    taluka: z.string().min(1, 'Taluka ID is required'),
    address: z.object({
      line1: z.string().min(1, 'Address line 1 is required'),
      line2: z.string().optional(),
      landmark: z.string().optional(),
    }),
    location: geoJsonSchema.optional(),
  }),
});

// Supplier Profile Update Schema (Supplier self-service)
export const updateSupplierProfileSchema = z.object({
  body: z.object({
    supplierName: z.string().min(1, 'Business name is required').max(200).optional(),
    businessName: z.string().min(1).max(200).optional(),
    ownerName: z.string().min(1, 'Owner name is required').max(100).optional(),
    phone: z.string().regex(/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number').optional(),
    whatsappNumber: z.string().regex(/^[6-9]\d{9}$/, 'Please provide a valid 10-digit Indian mobile number').optional().nullable(),
    profileImage: z.string().optional().nullable(),
    description: z.string().max(2000).optional().nullable(),
    address: z.object({
      line1: z.string().min(1),
      line2: z.string().optional(),
      landmark: z.string().optional(),
    }).optional(),
    village: z.string().optional(),
    taluka: z.string().optional(),
    district: z.string().optional(),
    state: z.string().optional(),
    location: geoJsonSchema.optional(),
    coordinates: z.tuple([z.number(), z.number()]).optional(),
    languages: z.array(z.enum(['mr', 'hi', 'en'])).optional(),
  }),
});

// Admin Update Supplier Status Schema
export const adminUpdateSupplierStatusSchema = z.object({
  body: z.object({
    status: z.enum(['Pending', 'Verified', 'Suspended']).optional(),
    verificationStatus: z.enum(['Pending', 'Verified', 'Suspended']).optional(),
    active: z.boolean().optional(),
  }),
});

// Rental Deal
export const createRentalDealSchema = z.object({
  body: z.object({
    equipmentId: z.string().min(1, 'Equipment ID is required'),
    farmerName: z.string().min(1, 'Farmer name is required'),
    farmerPhone: z.string().regex(/^[6-9]\d{9}$/, 'Valid 10-digit mobile number is required'),
    farmerVillage: z.string().optional().nullable(),
    farmerTaluka: z.string().optional().nullable(),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    durationHours: z.number().min(0).optional(),
    durationAcres: z.number().min(0).optional(),
    rateType: z.enum(['per_hour', 'per_acre', 'per_day', 'per_trip', 'negotiable', 'contact']).optional(),
    agreedRate: z.number().min(0, 'Agreed rate cannot be negative'),
    estimatedTotal: z.number().min(0).optional(),
    farmerNotes: z.string().max(500).optional(),
  }),
});

export const dealActionSchema = z.object({
  body: z.object({
    note: z.string().max(500).optional(),
    rejectionReason: z.string().max(500).optional(),
    finalTotal: z.number().min(0).optional(),
  }),
});

// Admin User Management
export const createAdminSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required'),
    email: z.string().email('Invalid email format'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['super_admin', 'admin']).default('admin'),
  }),
});

export const updateAdminSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    email: z.string().email().optional(),
    password: z.string().min(6).optional(),
    role: z.enum(['super_admin', 'admin']).optional(),
    active: z.boolean().optional(),
  }),
});

// Transaction Schemas
export const createTransactionSchema = z.object({
  body: z.object({
    equipmentId: z.string().min(1, 'Equipment ID is required'),
    farmerName: z.string().min(1, 'Farmer name is required').optional(),
    farmerPhone: z.string().regex(/^[6-9]\d{9}$/, 'Valid 10-digit mobile number is required').optional(),
    farmerVillage: z.string().optional().nullable(),
    farmerTaluka: z.string().optional().nullable(),
    startDate: z.string().min(1, 'Start date is required'),
    endDate: z.string().min(1, 'End date is required'),
    durationHours: z.number().min(0).optional(),
    durationAcres: z.number().min(0).optional(),
    quantity: z.number().min(1).default(1).optional(),
    rateType: z.enum(['per_hour', 'per_acre', 'per_day', 'per_trip', 'negotiable', 'contact']).optional(),
    agreedRate: z.number().min(0, 'Agreed rate cannot be negative'),
    estimatedTotal: z.number().min(0).optional(),
    farmerNotes: z.string().max(1000).optional(),
    location: z
      .object({
        villageName: z.string().optional(),
        talukaName: z.string().optional(),
        district: z.string().optional(),
        state: z.string().optional(),
        coordinates: geoJsonSchema.optional(),
      })
      .optional(),
  }),
});

export const transactionActionSchema = z.object({
  body: z.object({
    note: z.string().max(1000).optional(),
    reason: z.string().max(1000).optional(),
    cancellationReason: z.string().max(1000).optional(),
    rejectionReason: z.string().max(1000).optional(),
    finalTotal: z.number().min(0).optional(),
  }),
});


