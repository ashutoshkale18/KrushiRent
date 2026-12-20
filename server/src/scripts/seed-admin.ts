import dotenv from 'dotenv';
dotenv.config();

import { config } from '../config/index.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { Admin } from '../models/Admin.js';

export interface SeedAdminResult {
  created: boolean;
  message: string;
  adminId?: string;
  email?: string;
}

/**
 * Securely creates an initial super_admin user if one does not already exist.
 * - Creates super_admin only if none exists
 * - Prevents duplicates
 * - Securely hashes password via bcrypt in Admin model pre-save hook
 * - Never logs or exposes password
 */
export async function seedSuperAdmin(): Promise<SeedAdminResult> {
  const email = (process.env['ADMIN_EMAIL'] || config.admin.email || '').toLowerCase().trim();
  const password = process.env['ADMIN_PASSWORD'] || config.admin.password || '';
  const name = process.env['ADMIN_NAME'] || config.admin.name || 'KrushiRent Super Admin';

  if (!email || !password) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required to seed initial super_admin.');
  }

  // 1. Check if ANY super_admin already exists
  const existingSuperAdmin = await Admin.findOne({ role: 'super_admin' });
  if (existingSuperAdmin) {
    return {
      created: false,
      message: `Super_admin account already exists (${existingSuperAdmin.email}). Creation skipped to prevent duplicates.`,
      adminId: existingSuperAdmin._id.toString(),
      email: existingSuperAdmin.email,
    };
  }

  // 2. Check if an admin with the same email already exists
  const existingEmail = await Admin.findOne({ email });
  if (existingEmail) {
    return {
      created: false,
      message: `Admin with email ${email} already exists with role '${existingEmail.role}'. Creation skipped to prevent duplicates.`,
      adminId: existingEmail._id.toString(),
      email: existingEmail.email,
    };
  }

  // 3. Create the super_admin
  // passwordHash is passed raw; Admin schema pre('save') hook hashes with bcrypt.genSalt(12)
  const superAdmin = new Admin({
    name,
    email,
    passwordHash: password,
    role: 'super_admin',
    active: true,
  });

  await superAdmin.save();

  return {
    created: true,
    message: `Initial super_admin account created successfully for email: ${email}`,
    adminId: superAdmin._id.toString(),
    email: superAdmin.email,
  };
}

async function main() {
  let connected = false;
  try {
    await connectDatabase();
    connected = true;

    const result = await seedSuperAdmin();
    console.log(`[seed:admin] ${result.message}`);
  } catch (err: any) {
    console.error('[seed:admin] Error seeding super_admin:', err?.message || err);
    process.exitCode = 1;
  } finally {
    if (connected) {
      await disconnectDatabase();
    }
  }
}

// Run CLI directly if executed from command line
const isDirectExecution =
  process.argv[1] &&
  (process.argv[1].endsWith('seed-admin.ts') || process.argv[1].endsWith('seed-admin.js'));

if (isDirectExecution) {
  main();
}
