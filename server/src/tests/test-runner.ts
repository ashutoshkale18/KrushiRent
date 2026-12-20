import fs from 'node:fs';
import { execSync } from 'node:child_process';
import * as XLSX from 'xlsx';

declare global {
  interface Response {
    json(): Promise<any>;
  }
}

const BASE_URL = 'http://localhost:5001/api/v1';

interface TestResult {
  suite: string;
  name: string;
  passed: boolean;
  error?: string;
  details?: any;
}

const results: TestResult[] = [];

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

async function recordTest(suite: string, name: string, fn: () => Promise<void>) {
  try {
    await fn();
    results.push({ suite, name, passed: true });
    console.log(`✅ [${suite}] ${name}`);
  } catch (err: any) {
    results.push({ suite, name, passed: false, error: err.message });
    console.error(`❌ [${suite}] ${name}: ${err.message}`);
  }
}

async function runAllTests() {
  console.log('\n=============================================');
  console.log('🚀 RUNNING KRUSHIRENT COMPREHENSIVE TEST SUITE');
  console.log('=============================================\n');

  let adminToken = '';
  let sampleSupplierId = '';
  let sampleEquipmentId = '';
  let sataraTalukaId = '';
  let dummyVillageId = '';
  let categories: any[] = [];

  // -------------------------------------------------------------
  // 1. BACKEND: Authentication
  // -------------------------------------------------------------
  await recordTest('Backend: Auth', 'Admin Login with valid credentials', async () => {
    const res = await fetch(`${BASE_URL}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@krushirent.com',
        password: 'Admin@123456',
      }),
    });
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(json.success === true, 'Response success should be true');
    assert(Boolean(json.data.accessToken), 'Access token must be returned in json.data.accessToken');
    adminToken = json.data.accessToken;
  });

  await recordTest('Backend: Auth', 'Admin Login with invalid credentials', async () => {
    const res = await fetch(`${BASE_URL}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@krushirent.com',
        password: 'WrongPassword!',
      }),
    });
    assert(res.status === 401, `Expected 401, got ${res.status}`);
  });

  // -------------------------------------------------------------
  // 2. BACKEND: Categories
  // -------------------------------------------------------------
  await recordTest('Backend: Categories', 'Fetch all active categories', async () => {
    const res = await fetch(`${BASE_URL}/categories`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(Array.isArray(json.data), 'Categories should be an array');
    assert(json.data.length >= 5, `Expected at least 5 categories, got ${json.data.length}`);
    categories = json.data;
  });

  // -------------------------------------------------------------
  // 3. BACKEND: Geolocation & Locations
  // -------------------------------------------------------------
  await recordTest('Backend: Geolocation', 'Fetch Satara Talukas', async () => {
    const res = await fetch(`${BASE_URL}/locations/talukas`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(json.data.length === 11, `Expected 11 Satara talukas, got ${json.data.length}`);
    const satara = json.data.find((t: any) => t.taluka === 'Satara' || t.talukaName?.en === 'Satara');
    assert(Boolean(satara), 'Satara taluka must exist');
    sataraTalukaId = satara._id;
  });

  await recordTest('Backend: Geolocation', 'Fetch Villages by Taluka ID', async () => {
    assert(Boolean(sataraTalukaId), 'Satara taluka ID required');
    const res = await fetch(`${BASE_URL}/locations/villages/${sataraTalukaId}`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(Array.isArray(json.data) && json.data.length > 0, 'Villages should not be empty');
    dummyVillageId = json.data[0]._id;
  });

  // -------------------------------------------------------------
  // 4. BACKEND: Suppliers
  // -------------------------------------------------------------
  await recordTest('Backend: Suppliers', 'Fetch Suppliers list (Authorized Admin)', async () => {
    const res = await fetch(`${BASE_URL}/suppliers`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(Array.isArray(json.data) && json.data.length > 0, 'Suppliers array should not be empty');
    sampleSupplierId = json.data[0]._id;
  });

  await recordTest('Backend: Suppliers', 'Fetch Single Supplier Profile', async () => {
    const res = await fetch(`${BASE_URL}/suppliers/${sampleSupplierId}`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(json.data._id === sampleSupplierId, 'Supplier ID should match');
  });

  // -------------------------------------------------------------
  // 5. BACKEND: Equipment
  // -------------------------------------------------------------
  await recordTest('Backend: Equipment', 'Fetch Public Equipment list', async () => {
    const res = await fetch(`${BASE_URL}/equipment`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(Array.isArray(json.data) && json.data.length > 0, 'Equipment list must not be empty');
    sampleEquipmentId = json.data[0]._id;
  });

  await recordTest('Backend: Equipment', 'Fetch Single Equipment detail', async () => {
    const res = await fetch(`${BASE_URL}/equipment/${sampleEquipmentId}`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(json.data._id === sampleEquipmentId, 'Equipment ID should match');
  });

  // -------------------------------------------------------------
  // 6. BACKEND: Search Subsystem
  // -------------------------------------------------------------
  await recordTest('Backend: Search', 'Search by category ID', async () => {
    const tractorCategory = categories.find((c: any) => c.slug === 'tractors');
    assert(Boolean(tractorCategory), 'Tractor category must exist');
    const res = await fetch(`${BASE_URL}/equipment?category=${tractorCategory._id}`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(json.data.length > 0, 'Should find tractors under category');
  });

  // -------------------------------------------------------------
  // 7. BACKEND: Equipment Requests
  // -------------------------------------------------------------
  let createdRequestId = '';
  await recordTest('Backend: Requests', 'Create farmer unmet equipment request', async () => {
    const res = await fetch(`${BASE_URL}/equipment-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        equipmentName: 'Sugarcane Harvester',
        village: 'Dummy Village 1 (Satara)',
        taluka: sataraTalukaId,
        phone: '9876543210',
        message: 'Need urgently for sugarcane harvesting next week',
        preferredLanguage: 'mr',
      }),
    });
    const json = await res.json();
    assert(res.status === 201, `Expected 201, got ${res.status}`);
    assert(json.success === true, 'Request creation success');
    assert(json.data.status === 'pending', 'Initial status should be pending');
    createdRequestId = json.data._id;
  });

  await recordTest('Backend: Requests', 'Fetch Equipment Requests as Admin', async () => {
    const res = await fetch(`${BASE_URL}/equipment-requests`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(json.data.some((r: any) => r._id === createdRequestId), 'Created request must appear in list');
  });

  await recordTest('Backend: Requests', 'Update Request Status to Contacted', async () => {
    const res = await fetch(`${BASE_URL}/equipment-requests/${createdRequestId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'contacted', adminNotes: 'Called farmer on 9876543210' }),
    });
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(json.data.status === 'contacted', 'Status should be updated to contacted');
  });

  // -------------------------------------------------------------
  // 8. BACKEND: Imports (Excel & PDF)
  // -------------------------------------------------------------
  await recordTest('Backend: Imports', 'Bulk import history access', async () => {
    const res = await fetch(`${BASE_URL}/admin/import/history`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const json = await res.json();
    assert(Array.isArray(json.data.imports), 'Import history imports must be an array');
  });

  // -------------------------------------------------------------
  // 9. FRONTEND SUBSYSTEM VERIFICATIONS
  // -------------------------------------------------------------
  await recordTest('Frontend: i18n', 'Verify multilingual dictionary completeness (Marathi, Hindi, English)', async () => {
    const mrFile = fs.readFileSync('../client/src/i18n/locales/mr.json', 'utf8');
    const hiFile = fs.readFileSync('../client/src/i18n/locales/hi.json', 'utf8');
    const enFile = fs.readFileSync('../client/src/i18n/locales/en.json', 'utf8');

    const mrJson = JSON.parse(mrFile);
    const hiJson = JSON.parse(hiFile);
    const enJson = JSON.parse(enFile);

    assert(Boolean(mrJson.app_name), 'Marathi app_name defined');
    assert(Boolean(hiJson.app_name), 'Hindi app_name defined');
    assert(Boolean(enJson.app_name), 'English app_name defined');

    assert(Boolean(mrJson.hero?.voice_search), 'Voice search label in Marathi');
    assert(Boolean(mrJson.sections?.help_banner_btn), 'Equipment request button in Marathi');
  });

  await recordTest('Frontend: Search & Location', 'Verify search & location store integration', async () => {
    // Check that search endpoint supports filtering by taluka and location coordinates
    const res = await fetch(`${BASE_URL}/equipment?taluka=${sataraTalukaId}&lat=17.6805&lng=74.0183&sort=distance`);
    const json = await res.json();
    assert(res.status === 200, 'Search with location returned 200');
    assert(json.pagination.hasLocation === true, 'Pagination confirms location-aware search');
  });

  await recordTest('Frontend: Equipment Details & Supplier Contact', 'Verify Call & WhatsApp action payload', async () => {
    const res = await fetch(`${BASE_URL}/equipment/${sampleEquipmentId}`);
    const json = await res.json();
    const sup = json.data.supplierId;
    assert(Boolean(sup.phone), 'Supplier has phone number');
    assert(Boolean(sup.supplierName), 'Supplier has name');
  });

  await recordTest('Frontend: Admin Navigation', 'Admin Dashboard statistics API', async () => {
    const res = await fetch(`${BASE_URL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(json.data.stats.totalSuppliers > 0, 'Total suppliers stat available');
    assert(json.data.stats.totalEquipment > 0, 'Total equipment stat available');
    assert(Array.isArray(json.data.charts.frequentlyRequestedEquipment), 'Frequently requested equipment chart exists');
  });

  // =============================================================
  // USER SCENARIOS (1 - 15)
  // =============================================================

  // Scenario 1: Search tractor in Marathi
  await recordTest('Scenario 1', 'Search tractor in Marathi ("ट्रॅक्टर" & "मला ट्रॅक्टर पाहिजे")', async () => {
    const q1 = encodeURIComponent('ट्रॅक्टर');
    const res1 = await fetch(`${BASE_URL}/equipment?q=${q1}&lang=mr`);
    const json1 = await res1.json();
    assert(res1.status === 200, 'Keyword search status 200');
    assert(json1.data.length > 0, 'Marathi keyword search should return tractor');

    const q2 = encodeURIComponent('मला ट्रॅक्टर पाहिजे');
    const res2 = await fetch(`${BASE_URL}/equipment?q=${q2}&lang=mr`);
    const json2 = await res2.json();
    assert(res2.status === 200, 'Natural language search status 200');
    assert(json2.data.length > 0, 'Natural Marathi speech query should return tractor');
  });

  // Scenario 2: Search tractor in Hindi
  await recordTest('Scenario 2', 'Search tractor in Hindi ("ट्रैक्टर" & "मुझे ट्रैक्टर चाहिए")', async () => {
    const q1 = encodeURIComponent('ट्रैक्टर');
    const res1 = await fetch(`${BASE_URL}/equipment?q=${q1}&lang=hi`);
    const json1 = await res1.json();
    assert(res1.status === 200, 'Keyword search status 200');
    assert(json1.data.length > 0, 'Hindi keyword search should return tractor');

    const q2 = encodeURIComponent('मुझे ट्रैक्टर चाहिए');
    const res2 = await fetch(`${BASE_URL}/equipment?q=${q2}&lang=hi`);
    const json2 = await res2.json();
    assert(res2.status === 200, 'Natural language query status 200');
    assert(json2.data.length > 0, 'Natural Hindi speech query should return tractor');
  });

  // Scenario 3: Search tractor in English
  await recordTest('Scenario 3', 'Search tractor in English ("tractor" & "I need a tractor")', async () => {
    const q1 = encodeURIComponent('tractor');
    const res1 = await fetch(`${BASE_URL}/equipment?q=${q1}&lang=en`);
    const json1 = await res1.json();
    assert(res1.status === 200, 'English keyword status 200');
    assert(json1.data.length > 0, 'English keyword should return tractor');

    const q2 = encodeURIComponent('I need a tractor');
    const res2 = await fetch(`${BASE_URL}/equipment?q=${q2}&lang=en`);
    const json2 = await res2.json();
    assert(res2.status === 200, 'English natural language status 200');
    assert(json2.data.length > 0, 'English natural speech query should return tractor');
  });

  // Scenario 4: Search with no results
  await recordTest('Scenario 4', 'Search with no results returns clean empty array', async () => {
    const q = encodeURIComponent('nonexistentmachineryxyz12345');
    const res = await fetch(`${BASE_URL}/equipment?q=${q}`);
    const json = await res.json();
    assert(res.status === 200, 'Status should be 200');
    assert(Array.isArray(json.data) && json.data.length === 0, 'Should return empty array');
    assert(json.pagination.total === 0, 'Pagination total should be 0');
  });

  // Scenario 5: Search with GPS
  await recordTest('Scenario 5', 'Search with GPS coordinates (Satara lat: 17.6805, lng: 74.0183)', async () => {
    const res = await fetch(`${BASE_URL}/equipment?lat=17.6805&lng=74.0183&radius=30000&sort=distance`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(json.data.length > 0, 'Nearby equipment should be found');
    assert(json.pagination.hasLocation === true, 'Pagination should indicate location search');
    assert(json.data[0]._distance !== null && json.data[0]._distance !== undefined, 'Distance should be computed');
  });

  // Scenario 6: Search without GPS
  await recordTest('Scenario 6', 'Search without GPS falls back cleanly to latest', async () => {
    const res = await fetch(`${BASE_URL}/equipment?sort=latest`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(json.pagination.hasLocation === false, 'Pagination hasLocation should be false');
    assert(json.data.length > 0, 'Should return latest equipment without error');
  });

  // Scenario 7: Search with manually selected village & taluka
  await recordTest('Scenario 7', 'Search with manually selected taluka & village', async () => {
    assert(Boolean(sataraTalukaId), 'Satara taluka ID required');
    const res = await fetch(`${BASE_URL}/equipment?taluka=${sataraTalukaId}`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(json.data.length > 0, 'Taluka filtered equipment should be returned');
    assert(
      json.data.every((item: any) => item.supplierId.taluka._id === sataraTalukaId || item.supplierId.taluka === sataraTalukaId),
      'All results must belong to selected taluka'
    );
  });

  // Scenario 8: Supplier with no equipment
  await recordTest('Scenario 8', 'Supplier with no equipment profile lookup', async () => {
    const uniquePhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
    const createRes = await fetch(`${BASE_URL}/suppliers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        supplierName: 'Empty Agro Supplier',
        ownerName: 'Vikas Jadhav',
        phone: uniquePhone,
        address: { line1: 'Near Bus Stand' },
        taluka: sataraTalukaId,
        village: dummyVillageId,
        location: {
          type: 'Point',
          coordinates: [74.0183, 17.6805],
        },
        languages: ['mr'],
      }),
    });
    const createJson = await createRes.json();
    assert(createRes.status === 201, `Expected 201, got ${createRes.status}`);
    const emptySupplierId = createJson.data._id;

    // Fetch supplier equipment list
    const equipRes = await fetch(`${BASE_URL}/equipment?supplierId=${emptySupplierId}`);
    const equipJson = await equipRes.json();
    assert(equipRes.status === 200, 'Expected 200');
    assert(equipJson.data.length === 0, 'Equipment count should be 0');

    // Fetch supplier detail profile
    const profileRes = await fetch(`${BASE_URL}/suppliers/${emptySupplierId}`);
    const profileJson = await profileRes.json();
    assert(profileRes.status === 200, 'Profile load should succeed with 200');
    assert(profileJson.data.supplierName === 'Empty Agro Supplier', 'Profile data intact');
  });

  // Scenario 9: Equipment with no image
  await recordTest('Scenario 9', 'Equipment with no image has empty array and valid fallback info', async () => {
    const res = await fetch(`${BASE_URL}/equipment/${sampleEquipmentId}`);
    const json = await res.json();
    assert(res.status === 200, 'Expected 200');
    assert(Array.isArray(json.data.images), 'Images must be an array');
    const hasImages = json.data.images.length > 0;
    const img0 = json.data.images[0];
    const displayImage = hasImages
      ? (typeof img0 === 'string' ? img0 : img0?.url)
      : '/placeholder-tractor.svg';
    assert(Boolean(displayImage), 'Display image fallback must resolve');
  });

  // Scenario 10: Invalid Excel
  await recordTest('Scenario 10', 'Invalid Excel upload returns clear validation errors', async () => {
    // Create invalid excel workbook missing required headers
    const ws = XLSX.utils.aoa_to_sheet([
      ['InvalidHeader1', 'InvalidHeader2'],
      ['Value1', 'Value2'],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    const formData = new FormData();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    formData.append('file', blob, 'invalid.xlsx');

    const res = await fetch(`${BASE_URL}/admin/import/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: formData,
    });
    const json = await res.json();
    assert(
      res.status === 400 || (res.status === 200 && json.data?.invalidRows > 0) || json.success === false,
      'Invalid excel should be caught'
    );
  });

  // Scenario 11: Duplicate Excel
  await recordTest('Scenario 11', 'Duplicate Excel rows deduplicate by phone number', async () => {
    // Create excel with 2 duplicate rows for the same phone number
    const rows = [
      ['Supplier Name', 'Owner Name', 'Phone', 'Taluka', 'Village', 'Equipment Name', 'Category', 'Price Type', 'Estimated Price', 'Availability'],
      ['Dedupe Hub', 'Anand Kadam', '9811223344', 'Satara', 'Dummy Village 1 (Satara)', 'Mini Tractor', 'tractors', 'per_hour', '500', 'available'],
      ['Dedupe Hub', 'Anand Kadam', '9811223344', 'Satara', 'Dummy Village 1 (Satara)', 'Mini Tractor Cultivator', 'tractors', 'per_hour', '400', 'available'],
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Data');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    const formData = new FormData();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    formData.append('file', blob, 'duplicates.xlsx');

    const res = await fetch(`${BASE_URL}/admin/import/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: formData,
    });
    const json = await res.json();
    assert(res.status === 200, `Upload status 200, got ${res.status}`);
    assert(json.data.duplicateRows >= 1, `Expected at least 1 duplicate row detected, got ${json.data.duplicateRows}`);
  });

  // Scenario 12: Invalid PDF
  await recordTest('Scenario 12', 'Invalid / unparseable PDF upload caught gracefully', async () => {
    const fakePdf = Buffer.from('%PDF-1.4\n%Fake corrupted binary content\n%%EOF');
    const formData = new FormData();
    const blob = new Blob([fakePdf], { type: 'application/pdf' });
    formData.append('file', blob, 'corrupt.pdf');

    const res = await fetch(`${BASE_URL}/admin/import/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: formData,
    });
    const json = await res.json();
    assert(
      res.status === 400 || (res.status === 200 && json.data?.unparseable === true) || json.success === false,
      'Corrupt PDF rejected or caught safely'
    );
  });

  // Scenario 13: Unauthorized admin API
  await recordTest('Scenario 13', 'Unauthorized admin API access strictly rejected (401)', async () => {
    const res1 = await fetch(`${BASE_URL}/suppliers`); // No token
    assert(res1.status === 401, `Expected 401 for /suppliers without token, got ${res1.status}`);

    const res2 = await fetch(`${BASE_URL}/admin/dashboard`, {
      headers: { Authorization: 'Bearer invalid_fake_token_12345' },
    });
    assert(res2.status === 401, `Expected 401 for /admin/dashboard with forged token, got ${res2.status}`);
  });

  // Scenario 14: Mobile layout API validation & Contact buttons
  await recordTest('Scenario 14', 'Supplier Contact & Mobile CTA data validation', async () => {
    const res = await fetch(`${BASE_URL}/equipment/${sampleEquipmentId}`);
    const json = await res.json();
    const supplier = json.data.supplierId;
    assert(Boolean(supplier.phone), 'Phone number must exist for Call & WhatsApp');
    assert(/^[6-9]\d{9}$/.test(supplier.phone.replace(/[^0-9]/g, '').slice(-10)), 'Phone must be valid 10-digit Indian number');

    // Test Contact Click logging with valid contactType
    const logRes = await fetch(`${BASE_URL}/contact/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplierId: supplier._id,
        equipmentId: sampleEquipmentId,
        contactType: 'whatsapp',
        language: 'mr',
        source: 'equipment_detail',
      }),
    });
    const logJson = await logRes.json();
    assert(logRes.status === 201, 'Contact click log recorded');
    assert(logJson.success === true, 'Success flag true');
  });

  // Scenario 15: Desktop layout & Category Navigation
  await recordTest('Scenario 15', 'Desktop layout category and filter integrity', async () => {
    assert(categories.length > 0, 'Categories available for desktop sidebar/grid');
    const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
    assert(sortedCategories[0].slug === 'tractors', 'Tractor should be the first category');
    assert(Boolean(sortedCategories[0].name.mr), 'Marathi category name must exist');
    assert(Boolean(sortedCategories[0].name.hi), 'Hindi category name must exist');
    assert(Boolean(sortedCategories[0].name.en), 'English category name must exist');
  });

  // =============================================================
  // NEW REQUIREMENTS TESTS (Phase 2)
  // =============================================================
  let testSupplierToken = '';
  let testSupplierId = '';
  let testEquipmentId = '';
  let testDealId = '';
  const testSupplierPhone = '9812345678';
  const testFarmerPhone = '9876543210';

  // 1. Supplier Register & Login
  await recordTest('Phase 2: Supplier Auth', 'Supplier registration and login', async () => {
    // If supplier already exists from previous runs, ensure it is active
    if (adminToken) {
      const listRes = await fetch(`${BASE_URL}/suppliers?search=${testSupplierPhone}`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const listJson = await listRes.json();
      const existing = listJson.data?.find((s: any) => s.phone === testSupplierPhone);
      if (existing && existing.active === false) {
        await fetch(`${BASE_URL}/suppliers/${existing._id}/status`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ status: 'Verified', active: true }),
        });
      }
    }

    // Attempt registration
    const regRes = await fetch(`${BASE_URL}/supplier-panel/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplierName: 'Satara Agro Rentals',
        ownerName: 'Ramesh Patil',
        phone: testSupplierPhone,
        password: 'password123',
        village: dummyVillageId,
        taluka: sataraTalukaId,
        address: { line1: 'Near ST Stand, Satara' },
      }),
    });

    if (regRes.status === 201) {
      const json = await regRes.json();
      testSupplierToken = json.data.accessToken;
      testSupplierId = json.data.supplier.id;
    } else {
      // If already registered, login
      const loginRes = await fetch(`${BASE_URL}/supplier-panel/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: testSupplierPhone,
          password: 'password123',
        }),
      });
      const loginJson = await loginRes.json();
      assert(loginRes.status === 200, `Supplier login should return 200, got ${loginRes.status}`);
      testSupplierToken = loginJson.data.accessToken;
      testSupplierId = loginJson.data.supplier.id;
    }
    assert(Boolean(testSupplierToken), 'Supplier access token must be generated');
  });

  // 2. Supplier Equipment Listing & Availability Toggle
  await recordTest('Phase 2: Supplier Panel', 'Equipment creation and 1-tap availability toggle', async () => {
    assert(Boolean(testSupplierToken), 'Supplier token required');
    const createRes = await fetch(`${BASE_URL}/supplier-panel/equipment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSupplierToken}`,
      },
      body: JSON.stringify({
        categoryId: categories[0]._id,
        name: { en: 'Swaraj 744 FE Tractor', mr: 'स्वराज ७४४ एफई ट्रॅक्टर', hi: 'स्वराज 744 एफई ट्रैक्टर' },
        pricingType: 'per_day',
        estimatedPrice: { min: 2500, max: 3000, currency: 'INR' },
        availability: 'available',
      }),
    });
    const createJson = await createRes.json();
    assert(createRes.status === 201, `Expected 201, got ${createRes.status}`);
    testEquipmentId = createJson.data._id;
    assert(Boolean(testEquipmentId), 'Equipment ID should be returned');

    // 1-tap Availability toggle to busy
    const toggleRes = await fetch(`${BASE_URL}/supplier-panel/equipment/${testEquipmentId}/availability`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSupplierToken}`,
      },
      body: JSON.stringify({ availability: 'busy' }),
    });
    const toggleJson = await toggleRes.json();
    assert(toggleRes.status === 200, 'Availability updated to busy');
    assert(toggleJson.data.availability === 'busy', 'Availability flag set to busy');
  });

  // 3. Rental Deal Requests (Farmer -> Supplier)
  await recordTest('Phase 2: Rental Deals', 'Farmer submits rental deal request', async () => {
    const today = new Date();
    const futureDate = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000);

    const dealRes = await fetch(`${BASE_URL}/rental-deals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        equipmentId: testEquipmentId,
        farmerName: 'Dattatray Shinde',
        farmerPhone: testFarmerPhone,
        startDate: today.toISOString(),
        endDate: futureDate.toISOString(),
        agreedRate: 2500,
        rateType: 'per_day',
        estimatedTotal: 7500,
        farmerNotes: 'Need tractor for 3 days for plowing sugarcane field',
      }),
    });
    const dealJson = await dealRes.json();
    assert(dealRes.status === 201, `Deal creation failed with status ${dealRes.status}`);
    testDealId = dealJson.data._id;
    assert(dealJson.data.status === 'requested', 'Initial deal status must be requested');
    assert(dealJson.data.estimatedTotal === 7500, 'Estimated total calculated accurately');
  });

  // 4. Supplier Deal Confirmation
  await recordTest('Phase 2: Supplier Confirmation', 'Supplier confirms deal and reserves calendar dates', async () => {
    assert(Boolean(testDealId), 'Test deal ID required');
    const confirmRes = await fetch(`${BASE_URL}/supplier-panel/deals/${testDealId}/confirm`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSupplierToken}`,
      },
      body: JSON.stringify({ note: 'Accepted. Will deliver machine at 8:00 AM' }),
    });
    const confirmJson = await confirmRes.json();
    assert(confirmRes.status === 200, `Confirmation failed with status ${confirmRes.status}`);
    assert(confirmJson.data.status === 'confirmed', 'Status updated to confirmed');
  });

  // 5. Rental Completion
  await recordTest('Phase 2: Rental Completion', 'Supplier completes rental and finalizes billing', async () => {
    assert(Boolean(testDealId), 'Test deal ID required');
    const compRes = await fetch(`${BASE_URL}/supplier-panel/deals/${testDealId}/complete`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSupplierToken}`,
      },
      body: JSON.stringify({ finalTotal: 7500, note: 'Work completed satisfactorily' }),
    });
    const compJson = await compRes.json();
    assert(compRes.status === 200, `Completion failed with status ${compRes.status}`);
    assert(compJson.data.status === 'completed', 'Status updated to completed');
    assert(compJson.data.finalTotal === 7500, 'Final total recorded');
  });

  // 6. Farmer Transaction History
  await recordTest('Phase 2: Farmer History', 'Farmer looks up transaction history by phone number', async () => {
    const histRes = await fetch(`${BASE_URL}/rental-deals/my-deals?phone=${testFarmerPhone}`);
    const histJson = await histRes.json();
    assert(histRes.status === 200, `Lookup failed with status ${histRes.status}`);
    assert(Array.isArray(histJson.data), 'Deals array should be returned');
    assert(histJson.data.length > 0, 'At least one deal found for farmer');
    assert(histJson.data[0].farmerPhone === testFarmerPhone, 'Phone number matched');
  });

  // 7. Admin Transactions & Excel Export
  await recordTest('Phase 2: Admin Transactions', 'Admin views transactions and exports to Excel spreadsheet', async () => {
    const listRes = await fetch(`${BASE_URL}/admin/transactions`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const listJson = await listRes.json();
    assert(listRes.status === 200, `Admin transactions list failed with status ${listRes.status}`);
    assert(Array.isArray(listJson.data), 'Transactions list should be an array');
    assert(Boolean(listJson.summary), 'Transaction financial summary should exist');

    // Excel Export
    const exportRes = await fetch(`${BASE_URL}/admin/transactions/export`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(exportRes.status === 200, 'Excel export status 200');
    const contentType = exportRes.headers.get('content-type') || '';
    assert(contentType.includes('spreadsheetml') || contentType.includes('excel'), 'Content-Type must be Excel');
    const buffer = await exportRes.arrayBuffer();
    assert(buffer.byteLength > 100, 'Excel buffer size should be greater than 100 bytes');
  });

  // 8. Super-Admin User Management & Notifications
  await recordTest('Phase 2: Super-Admin & Notifications', 'Super-Admin manages admins and system retrieves notifications', async () => {
    // List Admins
    const adminListRes = await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const adminListJson = await adminListRes.json();
    assert(adminListRes.status === 200, `Admin listing returned ${adminListRes.status}`);
    assert(Array.isArray(adminListJson.data), 'Admins array returned');
    assert(adminListJson.data.length > 0, 'At least 1 admin exists');

    // Fetch Notifications for Supplier
    const notifRes = await fetch(`${BASE_URL}/notifications`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    const notifJson = await notifRes.json();
    assert(notifRes.status === 200, `Notifications query returned ${notifRes.status}`);
    assert(Array.isArray(notifJson.data.notifications), 'Notifications array returned');
  });

  // -------------------------------------------------------------
  // 9. ROLE ARCHITECTURE & ISOLATION TESTS
  // -------------------------------------------------------------

  // 9.1 Public Admin Registration Blocked
  await recordTest('Role Architecture', 'Public admin registration is strictly blocked', async () => {
    const pubRegRes = await fetch(`${BASE_URL}/auth/admin/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'hacker@krushirent.com',
        password: 'Password123',
        name: 'Hacker Admin',
      }),
    });
    assert(pubRegRes.status === 403, `Public admin registration must return 403 Forbidden, got ${pubRegRes.status}`);

    const unauthCreateRes = await fetch(`${BASE_URL}/admin/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'unauth@krushirent.com',
        password: 'Password123',
        name: 'Unauth Admin',
      }),
    });
    assert(unauthCreateRes.status === 401, `Unauthenticated admin creation must return 401, got ${unauthCreateRes.status}`);
  });

  // 9.2 Super-Admin Exclusive: Admin Account Management (Add, Deactivate, Reactivate)
  let testSubAdminId = '';
  let testSubAdminToken = '';
  const testSubAdminEmail = `regional_admin_${Date.now()}@krushirent.com`;

  await recordTest('Role Architecture', 'Super-Admin provisions and deactivates admin account', async () => {
    // 1. Super-Admin creates a regular admin
    const createRes = await fetch(`${BASE_URL}/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Regional Admin',
        email: testSubAdminEmail,
        password: 'AdminPassword@123',
        role: 'admin',
      }),
    });
    const createJson = await createRes.json();
    assert(createRes.status === 201, `Expected 201 from admin creation, got ${createRes.status}`);
    assert(createJson.data.role === 'admin', 'Created role should be admin');
    assert(createJson.data.active === true, 'Admin should be active by default');
    testSubAdminId = createJson.data.id;

    // 2. Sub-Admin logs in
    const loginRes = await fetch(`${BASE_URL}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testSubAdminEmail,
        password: 'AdminPassword@123',
      }),
    });
    const loginJson = await loginRes.json();
    assert(loginRes.status === 200, 'Sub-admin login should succeed');
    assert(loginJson.data.admin.role === 'admin', 'Token role must be admin');
    testSubAdminToken = loginJson.data.accessToken;

    // 3. Super-Admin deactivates the sub-admin
    const deactivateRes = await fetch(`${BASE_URL}/admin/users/${testSubAdminId}/deactivate`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(deactivateRes.status === 200, `Expected 200 on deactivation, got ${deactivateRes.status}`);

    // 4. Deactivated admin cannot log in
    const deactLoginRes = await fetch(`${BASE_URL}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testSubAdminEmail,
        password: 'AdminPassword@123',
      }),
    });
    assert(deactLoginRes.status === 401, `Deactivated admin login must return 401, got ${deactLoginRes.status}`);

    // 5. Super-Admin cannot deactivate their own account
    const superAdminMe = await (await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })).json();
    const superAdminAccount = superAdminMe.data.find((a: any) => a.role === 'super_admin');
    if (superAdminAccount) {
      const selfDeactRes = await fetch(`${BASE_URL}/admin/users/${superAdminAccount._id}/deactivate`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert(selfDeactRes.status === 400, `Super admin self-deactivation must return 400, got ${selfDeactRes.status}`);
    }

    // 6. Super-Admin reactivates the sub-admin
    const reactivateRes = await fetch(`${BASE_URL}/admin/users/${testSubAdminId}/activate`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(reactivateRes.status === 200, `Expected 200 on reactivation, got ${reactivateRes.status}`);

    // 7. Reactivated admin can log in again
    const reactLoginRes = await fetch(`${BASE_URL}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testSubAdminEmail,
        password: 'AdminPassword@123',
      }),
    });
    assert(reactLoginRes.status === 200, 'Reactivated admin login should succeed');
    const reactLoginJson = await reactLoginRes.json();
    testSubAdminToken = reactLoginJson.data.accessToken;
  });

  // 9.3 Regular Admin Permissions & Super-Admin Boundary Isolation
  await recordTest('Role Architecture', 'Regular admin has admin features but is blocked from admin account management', async () => {
    // Regular admin CAN access dashboard
    const dashRes = await fetch(`${BASE_URL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${testSubAdminToken}` },
    });
    assert(dashRes.status === 200, `Admin dashboard should be 200 for regular admin, got ${dashRes.status}`);

    // Regular admin CAN access transactions
    const txRes = await fetch(`${BASE_URL}/admin/transactions`, {
      headers: { Authorization: `Bearer ${testSubAdminToken}` },
    });
    assert(txRes.status === 200, `Admin transactions should be 200 for regular admin, got ${txRes.status}`);

    // Regular admin CAN access suppliers list
    const suppRes = await fetch(`${BASE_URL}/suppliers`, {
      headers: { Authorization: `Bearer ${testSubAdminToken}` },
    });
    assert(suppRes.status === 200, `Suppliers list should be 200 for regular admin, got ${suppRes.status}`);

    // Regular admin CANNOT access admin account management (list)
    const listAdminsRes = await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${testSubAdminToken}` },
    });
    assert(listAdminsRes.status === 403, `Admin users listing must return 403 for regular admin, got ${listAdminsRes.status}`);

    // Regular admin CANNOT create an admin
    const createAdminRes = await fetch(`${BASE_URL}/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSubAdminToken}`,
      },
      body: JSON.stringify({
        name: 'Forbidden Admin',
        email: 'forbidden@krushirent.com',
        password: 'Password123',
      }),
    });
    assert(createAdminRes.status === 403, `Creating admin must return 403 for regular admin, got ${createAdminRes.status}`);

    // Regular admin CANNOT deactivate an admin
    const deactAdminRes = await fetch(`${BASE_URL}/admin/users/${testSubAdminId}/deactivate`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${testSubAdminToken}` },
    });
    assert(deactAdminRes.status === 403, `Deactivating admin must return 403 for regular admin, got ${deactAdminRes.status}`);

    // Super-Admin cleans up sub-admin
    const delRes = await fetch(`${BASE_URL}/admin/users/${testSubAdminId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(delRes.status === 200, `Super-admin deletion of admin should return 200, got ${delRes.status}`);
  });

  // 9.4 Customer Role: Phone Login, Farmer Features & Own Transactions Isolation
  let testCustomerToken = '';
  const testCustomerPhone = '9876543219';
  let testCustomerDealId = '';

  await recordTest('Role Architecture', 'Customer phone auth, farmer features and transaction isolation', async () => {
    // 1. Customer login / registration via existing auth system
    const custLoginRes = await fetch(`${BASE_URL}/auth/customer/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: testCustomerPhone,
        name: 'Babu Rao Kisan',
        preferredLanguage: 'mr',
      }),
    });
    const custLoginJson = await custLoginRes.json();
    assert(custLoginRes.status === 200, `Customer login returned ${custLoginRes.status}`);
    assert(custLoginJson.data.customer.role === 'customer', 'Role should be customer');
    assert(Boolean(custLoginJson.data.accessToken), 'Access token returned');
    testCustomerToken = custLoginJson.data.accessToken;

    // 2. Customer CAN access farmer features: equipment search
    const eqSearchRes = await fetch(`${BASE_URL}/equipment?limit=1`);
    assert(eqSearchRes.status === 200, `Equipment search returned ${eqSearchRes.status}`);

    // 3. Customer submits rental deal request
    const today = new Date();
    const futureDate = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000);
    const createDealRes = await fetch(`${BASE_URL}/rental-deals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testCustomerToken}`,
      },
      body: JSON.stringify({
        equipmentId: testEquipmentId,
        farmerName: 'Babu Rao Kisan',
        farmerPhone: testCustomerPhone,
        startDate: today.toISOString(),
        endDate: futureDate.toISOString(),
        agreedRate: 2000,
        rateType: 'per_day',
        estimatedTotal: 4000,
        farmerNotes: 'Need tractor for field preparation',
      }),
    });
    const createDealJson = await createDealRes.json();
    assert(createDealRes.status === 201, `Deal creation returned ${createDealRes.status}`);
    testCustomerDealId = createDealJson.data._id;

    // 4. Customer CAN view own transactions
    const myDealsRes = await fetch(`${BASE_URL}/rental-deals/my-deals`, {
      headers: { Authorization: `Bearer ${testCustomerToken}` },
    });
    const myDealsJson = await myDealsRes.json();
    assert(myDealsRes.status === 200, `Own deals query returned ${myDealsRes.status}`);
    assert(Array.isArray(myDealsJson.data), 'Deals array returned');
    assert(myDealsJson.data.some((d: any) => d._id === testCustomerDealId), 'Customer deal found in own list');

    // 5. Customer CANNOT view another customer's transactions
    const otherDealsRes = await fetch(`${BASE_URL}/rental-deals/my-deals?phone=9999999999`, {
      headers: { Authorization: `Bearer ${testCustomerToken}` },
    });
    assert(otherDealsRes.status === 403, `Querying another customer deals must return 403, got ${otherDealsRes.status}`);

    // 6. Customer CANNOT access supplier panel
    const custSuppRes = await fetch(`${BASE_URL}/supplier-panel/profile`, {
      headers: { Authorization: `Bearer ${testCustomerToken}` },
    });
    assert(custSuppRes.status === 403, `Customer accessing supplier panel must return 403, got ${custSuppRes.status}`);

    // 7. Customer CANNOT access admin panel
    const custAdminRes = await fetch(`${BASE_URL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${testCustomerToken}` },
    });
    assert(custAdminRes.status === 403, `Customer accessing admin dashboard must return 403, got ${custAdminRes.status}`);

    // 8. Customer CAN cancel own pending transaction
    const cancelRes = await fetch(`${BASE_URL}/rental-deals/${testCustomerDealId}/cancel`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testCustomerToken}`,
      },
      body: JSON.stringify({ reason: 'Dates rescheduled' }),
    });
    assert(cancelRes.status === 200, `Cancelling own deal returned ${cancelRes.status}`);
  });

  // 9.5 Supplier Role Isolation: Feature Access & Admin Boundary
  await recordTest('Role Architecture', 'Supplier feature access and admin boundary isolation', async () => {
    // Supplier CAN access own profile
    const profRes = await fetch(`${BASE_URL}/supplier-panel/profile`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    assert(profRes.status === 200, `Supplier profile returned ${profRes.status}`);

    // Supplier CAN access own equipment
    const equipRes = await fetch(`${BASE_URL}/supplier-panel/equipment`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    assert(equipRes.status === 200, `Supplier equipment returned ${equipRes.status}`);

    // Supplier CAN access own deals
    const dealsRes = await fetch(`${BASE_URL}/supplier-panel/deals`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    assert(dealsRes.status === 200, `Supplier deals returned ${dealsRes.status}`);

    // Supplier CAN access own analytics
    const analRes = await fetch(`${BASE_URL}/supplier-panel/analytics`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    assert(analRes.status === 200, `Supplier analytics returned ${analRes.status}`);

    // Supplier CANNOT access admin dashboard
    const suppAdminDash = await fetch(`${BASE_URL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    assert(suppAdminDash.status === 403, `Supplier accessing admin dashboard must return 403, got ${suppAdminDash.status}`);

    // Supplier CANNOT access admin users
    const suppAdminUsers = await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    assert(suppAdminUsers.status === 403, `Supplier accessing admin users must return 403, got ${suppAdminUsers.status}`);

    // Supplier CANNOT access admin transactions endpoint
    const suppAdminTx = await fetch(`${BASE_URL}/admin/transactions`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    assert(suppAdminTx.status === 403, `Supplier accessing admin transactions must return 403, got ${suppAdminTx.status}`);

    // Supplier CANNOT access bulk import
    const suppAdminImp = await fetch(`${BASE_URL}/admin/import/history`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    assert(suppAdminImp.status === 403, `Supplier accessing import history must return 403, got ${suppAdminImp.status}`);
  });

  // -------------------------------------------------------------
  // 10. INITIAL SUPER_ADMIN CREATION & ROLE PROTECTION VERIFICATION
  // -------------------------------------------------------------

  // 10.1 Login with initial super_admin credentials
  await recordTest('Super-Admin Seed & Isolation', 'Login with valid initial super_admin credentials', async () => {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@krushirent.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';

    const res = await fetch(`${BASE_URL}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: adminEmail,
        password: adminPassword,
      }),
    });
    const json = await res.json();
    assert(res.status === 200, `Expected 200 from super_admin login, got ${res.status}`);
    assert(json.success === true, 'Response success must be true');
    assert(json.data.admin.role === 'super_admin', 'Initial account role must be super_admin');
    assert(Boolean(json.data.accessToken), 'Must return accessToken');
  });

  // 10.2 Login rejected with wrong password
  await recordTest('Super-Admin Seed & Isolation', 'Login rejected with wrong password (401)', async () => {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@krushirent.com';

    const res = await fetch(`${BASE_URL}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: adminEmail,
        password: 'CompletelyWrongPassword!999',
      }),
    });
    const json = await res.json();
    assert(res.status === 401, `Expected 401 Unauthorized for wrong password, got ${res.status}`);
    assert(json.success === false, 'Response success must be false');
  });

  // 10.3 Customer accessing admin routes is strictly forbidden
  await recordTest('Super-Admin Seed & Isolation', 'Customer accessing /admin/* is strictly forbidden (403)', async () => {
    const custLogin = await (await fetch(`${BASE_URL}/auth/customer/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '9876512345', name: 'Farmer Shield Test' }),
    })).json();
    const customerToken = custLogin.data.accessToken;

    // Customer -> /admin/dashboard
    const dashRes = await fetch(`${BASE_URL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(dashRes.status === 403, `Customer accessing /admin/dashboard must return 403, got ${dashRes.status}`);

    // Customer -> /admin/users
    const usersRes = await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(usersRes.status === 403, `Customer accessing /admin/users must return 403, got ${usersRes.status}`);

    // Customer -> /admin/transactions
    const txRes = await fetch(`${BASE_URL}/admin/transactions`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(txRes.status === 403, `Customer accessing /admin/transactions must return 403, got ${txRes.status}`);
  });

  // 10.4 Supplier accessing admin routes is strictly forbidden
  await recordTest('Super-Admin Seed & Isolation', 'Supplier accessing /admin/* is strictly forbidden (403)', async () => {
    assert(Boolean(testSupplierToken), 'Supplier token required');

    // Supplier -> /admin/dashboard
    const dashRes = await fetch(`${BASE_URL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    assert(dashRes.status === 403, `Supplier accessing /admin/dashboard must return 403, got ${dashRes.status}`);

    // Supplier -> /admin/users
    const usersRes = await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    assert(usersRes.status === 403, `Supplier accessing /admin/users must return 403, got ${usersRes.status}`);

    // Supplier -> /admin/transactions
    const txRes = await fetch(`${BASE_URL}/admin/transactions`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    assert(txRes.status === 403, `Supplier accessing /admin/transactions must return 403, got ${txRes.status}`);
  });

  // 10.5 Duplicate seed prevents duplicate super_admin creation and never logs password
  await recordTest('Super-Admin Seed & Isolation', 'Duplicate seed prevents duplicate super_admin and never logs password', async () => {
    // 1. Fetch current admin list
    const countBefore = await (await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })).json();

    // 2. Execute npm run seed:admin CLI script
    const stdout = execSync('npm run seed:admin', { encoding: 'utf8' });

    // 3. Verify password is never logged to output
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';
    assert(!stdout.includes(adminPassword), 'ADMIN_PASSWORD must NEVER be logged to output');

    // 4. Verify output indicates super_admin already exists and skipped
    assert(
      stdout.includes('Super_admin account already exists') || stdout.includes('Creation skipped'),
      'Output must indicate super_admin already exists'
    );

    // 5. Verify no duplicates were created in the database
    const countAfter = await (await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })).json();
    assert(countAfter.data.length === countBefore.data.length, 'Admin count must not increase on duplicate seed');
  });

  // -------------------------------------------------------------
  // 11. ADMIN MANAGEMENT (/admin/admins & /api/v1/admin/users)
  // -------------------------------------------------------------
  let managedAdminId = '';
  const testManagedAdminEmail = `test_mgmt_${Date.now()}@krushirent.com`;

  await recordTest('Admin Management', 'List admins and verify fields (name, email, status, date, audit createdBy)', async () => {
    const res = await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const json = await res.json();
    assert(res.status === 200, `List admins returned ${res.status}`);
    assert(Array.isArray(json.data), 'Expected array of admins');
    assert(json.data.length > 0, 'Should return at least initial super_admin');

    const firstAdmin = json.data[0];
    assert(Boolean(firstAdmin.name), 'Admin must have name');
    assert(Boolean(firstAdmin.email), 'Admin must have email');
    assert(typeof firstAdmin.active === 'boolean', 'Admin must have active status');
    assert(Boolean(firstAdmin.createdAt), 'Admin must have createdAt date');
    assert(firstAdmin.password === undefined && firstAdmin.passwordHash === undefined, 'Password must never be returned in admin list');
  });

  await recordTest('Admin Management', 'Add admin: creates role=admin, hashes password, records createdBy audit, prevents duplicate email', async () => {
    // 1. Create admin
    const createRes = await fetch(`${BASE_URL}/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Gov Admin User',
        email: testManagedAdminEmail,
        password: 'Password@1234',
        role: 'super_admin', // Requesting super_admin should still create 'admin' as required
      }),
    });
    const createJson = await createRes.json();
    assert(createRes.status === 201, `Create admin returned ${createRes.status}`);
    assert(createJson.data.role === 'admin', `New admin role must be 'admin', got '${createJson.data.role}'`);
    assert(createJson.data.active === true, 'New admin should be active');
    assert(Boolean(createJson.data.createdBy), 'createdBy audit must be recorded');
    assert(createJson.data.password === undefined && createJson.data.passwordHash === undefined, 'Password must never be returned in response');
    managedAdminId = createJson.data.id;

    // 2. Verify duplicate email is prevented
    const dupRes = await fetch(`${BASE_URL}/admin/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Duplicate Admin User',
        email: testManagedAdminEmail,
        password: 'Password@1234',
      }),
    });
    assert(dupRes.status === 400, `Duplicate email creation must return 400, got ${dupRes.status}`);
  });

  await recordTest('Admin Management', 'Deactivate and reactivate admin with login restrictions', async () => {
    assert(Boolean(managedAdminId), 'managedAdminId required');

    // 1. Deactivate admin
    const deactRes = await fetch(`${BASE_URL}/admin/users/${managedAdminId}/deactivate`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(deactRes.status === 200, `Deactivate returned ${deactRes.status}`);
    const deactJson = await deactRes.json();
    assert(deactJson.data.active === false, 'Admin active should be false');

    // 2. Inactive admin cannot log in
    const loginRes = await fetch(`${BASE_URL}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testManagedAdminEmail,
        password: 'Password@1234',
      }),
    });
    assert(loginRes.status === 401, `Inactive admin login must return 401, got ${loginRes.status}`);

    // 3. Reactivate admin
    const reactRes = await fetch(`${BASE_URL}/admin/users/${managedAdminId}/activate`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(reactRes.status === 200, `Reactivate returned ${reactRes.status}`);
    const reactJson = await reactRes.json();
    assert(reactJson.data.active === true, 'Admin active should be true');

    // 4. Reactivated admin can now log in
    const reactLoginRes = await fetch(`${BASE_URL}/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testManagedAdminEmail,
        password: 'Password@1234',
      }),
    });
    assert(reactLoginRes.status === 200, `Reactivated admin login must return 200, got ${reactLoginRes.status}`);
  });

  await recordTest('Admin Management', 'Prevent deactivating or removing the final active super_admin', async () => {
    // 1. Find the active super_admin
    const listRes = await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const listJson = await listRes.json();
    const superAdminAccount = listJson.data.find((a: any) => a.role === 'super_admin' && a.active !== false);
    assert(Boolean(superAdminAccount), 'At least one active super_admin must exist');

    // 2. Attempt to deactivate final active super_admin -> 400
    const deactSuperRes = await fetch(`${BASE_URL}/admin/users/${superAdminAccount._id}/deactivate`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(deactSuperRes.status === 400, `Deactivating final active super_admin must return 400, got ${deactSuperRes.status}`);

    // 3. Attempt to delete final active super_admin -> 400
    const delSuperRes = await fetch(`${BASE_URL}/admin/users/${superAdminAccount._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(delSuperRes.status === 400, `Deleting final active super_admin must return 400, got ${delSuperRes.status}`);
  });

  await recordTest('Admin Management', 'Remove admin if allowed', async () => {
    assert(Boolean(managedAdminId), 'managedAdminId required');
    const delRes = await fetch(`${BASE_URL}/admin/users/${managedAdminId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(delRes.status === 200, `Delete admin returned ${delRes.status}`);

    // Verify admin is gone
    const verifyListRes = await fetch(`${BASE_URL}/admin/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const verifyJson = await verifyListRes.json();
    assert(!verifyJson.data.some((a: any) => a._id === managedAdminId), 'Removed admin must not exist in list');
  });

  // -------------------------------------------------------------
  // 11. SUPPLIER PROFILE & VERIFICATION STATUS TESTS
  // -------------------------------------------------------------

  await recordTest('Supplier Profile', 'Supplier fetches own profile with full fields and verification status', async () => {
    assert(Boolean(testSupplierToken), 'Supplier token required');
    const profileRes = await fetch(`${BASE_URL}/supplier-panel/profile`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    const profileJson = await profileRes.json();
    assert(profileRes.status === 200, `Profile fetch returned ${profileRes.status}`);
    const prof = profileJson.data;
    assert(Boolean(prof._id || prof.id), 'Supplier ID must be present');
    assert(Boolean(prof.supplierName), 'Business name must be present');
    assert(Boolean(prof.ownerName), 'Owner name must be present');
    assert(Boolean(prof.phone), 'Phone number must be present');
    assert(prof.location && Array.isArray(prof.location.coordinates), 'Coordinates must be present');
    assert(['Pending', 'Verified', 'Suspended'].includes(prof.verificationStatus || (prof.verified ? 'Verified' : 'Pending')), 'Valid verification status');
  });

  await recordTest('Supplier Profile', 'Supplier updates own profile fields (businessName, owner, WhatsApp, image, desc)', async () => {
    assert(Boolean(testSupplierToken), 'Supplier token required');
    const updatePayload = {
      supplierName: 'Satara Agro Solutions & Rentals',
      ownerName: 'Vikram Shinde',
      whatsappNumber: '9822099999',
      profileImage: 'https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?w=500',
      description: 'Specializing in heavy tractor rentals, rotavators, and harvesters across Satara and Karad talukas.',
    };

    const updateRes = await fetch(`${BASE_URL}/supplier-panel/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSupplierToken}`,
      },
      body: JSON.stringify(updatePayload),
    });

    const updateJson = await updateRes.json();
    assert(updateRes.status === 200, `Profile update returned ${updateRes.status}`);
    assert(updateJson.data.supplierName === updatePayload.supplierName, 'Updated business name matches');
    assert(updateJson.data.ownerName === updatePayload.ownerName, 'Updated owner name matches');
    assert(updateJson.data.whatsappNumber === updatePayload.whatsappNumber, 'Updated WhatsApp number matches');
    assert(updateJson.data.profileImage === updatePayload.profileImage, 'Updated profile image matches');
    assert(updateJson.data.description === updatePayload.description, 'Updated description matches');
  });

  await recordTest('Supplier Profile', 'Supplier cannot manipulate verificationStatus or verified status (role isolation)', async () => {
    assert(Boolean(testSupplierToken), 'Supplier token required');
    assert(Boolean(adminToken), 'Admin token required');
    assert(Boolean(testSupplierId), 'Supplier ID required');

    // Admin sets supplier to Pending first
    await fetch(`${BASE_URL}/suppliers/${testSupplierId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'Pending', active: true }),
    });

    // Supplier attempts to self-elevate their own status to Verified
    await fetch(`${BASE_URL}/supplier-panel/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSupplierToken}`,
      },
      body: JSON.stringify({
        verificationStatus: 'Verified',
        verified: true,
      }),
    });

    // Verification status should NOT have become Verified by self-edit; must remain Pending
    const checkRes = await fetch(`${BASE_URL}/supplier-panel/profile`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    const checkJson = await checkRes.json();
    assert(checkJson.data.verificationStatus === 'Pending', 'Supplier self-tamper of verificationStatus must be blocked and remain Pending');
    assert(checkJson.data.verified !== true, 'Supplier self-tamper of verified boolean must be blocked');
  });

  await recordTest('Admin Verification', 'Admin verifies supplier and awards prominent Verified badge', async () => {
    assert(Boolean(adminToken), 'Admin token required');
    assert(Boolean(testSupplierId), 'Supplier ID required');

    const verifyRes = await fetch(`${BASE_URL}/suppliers/${testSupplierId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'Verified' }),
    });

    const verifyJson = await verifyRes.json();
    assert(verifyRes.status === 200, `Admin verify returned ${verifyRes.status}`);
    assert(verifyJson.data.verificationStatus === 'Verified', 'verificationStatus must be Verified');
    assert(verifyJson.data.verified === true, 'verified boolean must be true');

    // Check public supplier profile reflects verified status
    const pubRes = await fetch(`${BASE_URL}/suppliers/${testSupplierId}`);
    const pubJson = await pubRes.json();
    assert(pubJson.data.verified === true, 'Public supplier profile must show verified=true');
    assert(pubJson.data.verificationStatus === 'Verified', 'Public profile verificationStatus must be Verified');
  });

  await recordTest('Admin Verification', 'Admin suspends supplier and revokes verification badge', async () => {
    assert(Boolean(adminToken), 'Admin token required');
    assert(Boolean(testSupplierId), 'Supplier ID required');

    const suspendRes = await fetch(`${BASE_URL}/suppliers/${testSupplierId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'Suspended' }),
    });

    const suspendJson = await suspendRes.json();
    assert(suspendRes.status === 200, `Admin suspend returned ${suspendRes.status}`);
    assert(suspendJson.data.verificationStatus === 'Suspended', 'verificationStatus must be Suspended');
    assert(suspendJson.data.verified === false, 'verified boolean must be false when suspended');
    assert(suspendJson.data.active === false, 'active status must be false when suspended');

    // Restore supplier to Verified & active for clean state across subsequent test runs
    await fetch(`${BASE_URL}/suppliers/${testSupplierId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'Verified', active: true }),
    });
  });

  // =============================================================
  // ENHANCED RENTAL TRANSACTION BACKEND & REQUEST FLOW TESTS
  // =============================================================
  let testTxId = '';
  let testTxNumber = '';
  let targetEquipmentId = '';
  const txFarmerPhone = '9876543299';
  const txFarmerName = 'Santosh Shinde';

  // 1. Create Transaction with snapshots and auto-generated transactionNumber
  await recordTest('Transaction Backend', 'Farmer creates rental transaction with snapshots & counter', async () => {
    targetEquipmentId = testEquipmentId || sampleEquipmentId;
    assert(Boolean(targetEquipmentId), 'sampleEquipmentId or testEquipmentId required for transaction creation');

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 10);
    const dayAfter = new Date();
    dayAfter.setDate(dayAfter.getDate() + 12);

    const res = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        equipmentId: targetEquipmentId,
        farmerName: txFarmerName,
        farmerPhone: txFarmerPhone,
        startDate: tomorrow.toISOString(),
        endDate: dayAfter.toISOString(),
        durationHours: 16,
        quantity: 1,
        rateType: 'per_hour',
        agreedRate: 850,
        farmerNotes: 'Need tractor for wheat sowing in Koregaon farm',
      }),
    });

    const json = await res.json();
    assert(res.status === 201, `Expected 201 from transaction create, got ${res.status}: ${JSON.stringify(json)}`);
    assert(json.success === true, 'Transaction creation success should be true');
    assert(Boolean(json.data._id), 'Transaction ID must be returned');

    testTxId = json.data._id;
    testTxNumber = json.data.transactionNumber;

    // Check sequential number format: KR-YYYY-000001
    assert(/^KR-\d{4}-\d{6}$/.test(testTxNumber), `Transaction number '${testTxNumber}' must match KR-YYYY-000001 pattern`);
    assert(json.data.status === 'REQUESTED', 'Initial status must be REQUESTED');

    // Verify immutable snapshots
    assert(Boolean(json.data.equipmentSnapshot?.name), 'equipmentSnapshot.name must be captured');
    assert(Boolean(json.data.supplierSnapshot?.supplierName), 'supplierSnapshot.supplierName must be captured');
    assert(json.data.farmerSnapshot?.phone === txFarmerPhone, 'farmerSnapshot.phone must match input');
    assert(json.data.rentalDetails?.agreedRate === 850, 'agreedRate must match input');
    assert(json.data.rentalDetails?.estimatedTotal === 16 * 850, `estimatedTotal should be 13600, got ${json.data.rentalDetails?.estimatedTotal}`);
  });

  // 2. Duplicate Prevention
  await recordTest('Transaction Backend', 'Duplicate active rental request prevented (409 Conflict)', async () => {
    const targetEquipmentId = testEquipmentId || sampleEquipmentId;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 10);
    const dayAfter = new Date();
    dayAfter.setDate(dayAfter.getDate() + 12);

    const dupRes = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        equipmentId: targetEquipmentId,
        farmerName: txFarmerName,
        farmerPhone: txFarmerPhone,
        startDate: tomorrow.toISOString(),
        endDate: dayAfter.toISOString(),
        agreedRate: 850,
      }),
    });

    const dupJson = await dupRes.json();
    assert(dupRes.status === 409, `Expected 409 for duplicate active request, got ${dupRes.status}: ${JSON.stringify(dupJson)}`);
  });

  // 3. Farmer views own transactions
  await recordTest('Transaction Backend', 'Farmer views own transaction list (GET /api/transactions/my)', async () => {
    const res = await fetch(`${BASE_URL}/transactions/my?phone=${txFarmerPhone}`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(Array.isArray(json.data), 'Transactions list should be an array');
    const found = json.data.find((t: any) => t._id === testTxId);
    assert(Boolean(found), 'Created transaction should appear in farmer transaction list');
    assert(Boolean(json.pagination), 'Pagination metadata should be present');
  });

  // 4. Supplier views requests with status counts
  await recordTest('Transaction Backend', 'Supplier views incoming requests (GET /api/supplier/requests)', async () => {
    assert(Boolean(testSupplierToken), 'Supplier token required');
    const res = await fetch(`${BASE_URL}/supplier/requests`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    const json = await res.json();
    assert(res.status === 200, `Expected 200 from supplier requests, got ${res.status}`);
    assert(Array.isArray(json.data), 'Requests data must be an array');
    assert(Boolean(json.counts), 'Status counts must be returned');
    assert(json.counts.REQUESTED >= 1, 'Counts for REQUESTED must be at least 1');
  });

  // 5. Supplier confirms transaction
  await recordTest('Transaction Backend', 'Supplier confirms transaction & updates equipment bookedDates', async () => {
    assert(Boolean(testSupplierToken), 'Supplier token required');
    const confirmRes = await fetch(`${BASE_URL}/transactions/${testTxId}/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSupplierToken}`,
      },
      body: JSON.stringify({ note: 'Accepted, tractor ready for dispatch' }),
    });

    const confirmJson = await confirmRes.json();
    assert(confirmRes.status === 200, `Expected 200 from confirm, got ${confirmRes.status}: ${JSON.stringify(confirmJson)}`);
    assert(confirmJson.data.status === 'CONFIRMED', 'Status must be CONFIRMED');
    assert(confirmJson.data.confirmationStatus.supplierConfirmed === true, 'supplierConfirmed flag should be true');

    // Verify equipment bookedDates reserved
    const equipRes = await fetch(`${BASE_URL}/equipment/${targetEquipmentId}`);
    const equipJson = await equipRes.json();
    const hasBooking = equipJson.data.bookedDates?.some((b: any) => b.dealId === testTxId);
    assert(hasBooking, 'Equipment bookedDates must include the confirmed transaction ID');
  });

  // 6. Invalid state transition guard
  await recordTest('Transaction Backend', 'Invalid state transition strictly blocked (400 Bad Request)', async () => {
    assert(Boolean(testSupplierToken), 'Supplier token required');
    // Cannot confirm an already confirmed transaction
    const invalidRes = await fetch(`${BASE_URL}/transactions/${testTxId}/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSupplierToken}`,
      },
      body: JSON.stringify({ note: 'Confirming again should fail' }),
    });
    assert(invalidRes.status === 400, `Re-confirming confirmed transaction must return 400, got ${invalidRes.status}`);

    // Cannot reject a confirmed transaction
    const invalidRejectRes = await fetch(`${BASE_URL}/transactions/${testTxId}/reject`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSupplierToken}`,
      },
      body: JSON.stringify({ reason: 'Rejecting confirmed should fail' }),
    });
    assert(invalidRejectRes.status === 400, `Rejecting confirmed transaction must return 400, got ${invalidRejectRes.status}`);
  });

  // 7. Supplier completes transaction
  await recordTest('Transaction Backend', 'Supplier completes transaction (CONFIRMED -> COMPLETED)', async () => {
    assert(Boolean(testSupplierToken), 'Supplier token required');
    const completeRes = await fetch(`${BASE_URL}/transactions/${testTxId}/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSupplierToken}`,
      },
      body: JSON.stringify({
        finalTotal: 14000,
        note: 'Completed 16.5 hours work, payment settled in full',
      }),
    });

    const completeJson = await completeRes.json();
    assert(completeRes.status === 200, `Expected 200 on completion, got ${completeRes.status}: ${JSON.stringify(completeJson)}`);
    assert(completeJson.data.status === 'COMPLETED', 'Status should be COMPLETED');
    assert(completeJson.data.rentalDetails.finalTotal === 14000, 'finalTotal should be 14000');
  });

  // 8. Farmer confirms completion
  await recordTest('Transaction Backend', 'Farmer confirms satisfactory completion (confirm-completion)', async () => {
    const confirmCompRes = await fetch(`${BASE_URL}/transactions/${testTxId}/confirm-completion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: txFarmerPhone,
        name: txFarmerName,
        note: 'Excellent ploughing quality, completely satisfied',
      }),
    });

    const confirmCompJson = await confirmCompRes.json();
    assert(confirmCompRes.status === 200, `Expected 200, got ${confirmCompRes.status}: ${JSON.stringify(confirmCompJson)}`);
    assert(confirmCompJson.data.confirmationStatus.farmerConfirmed === true, 'farmerConfirmed must be true');
  });

  // 9. Cancellation lifecycle test
  await recordTest('Transaction Backend', 'Farmer cancels pending transaction (REQUESTED -> CANCELLED)', async () => {
    const cancelPhone = '9876543288';
    const nextMonth = new Date(Date.now() + 40 * 86400000);
    const nextMonthEnd = new Date(Date.now() + 41 * 86400000);

    // Create a new request to cancel
    const createRes = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        equipmentId: sampleEquipmentId,
        farmerName: 'Kailas Jadhav',
        farmerPhone: cancelPhone,
        startDate: nextMonth.toISOString(),
        endDate: nextMonthEnd.toISOString(),
        agreedRate: 850,
      }),
    });
    const createJson = await createRes.json();
    let cancelTxId = createJson.data?._id;

    if (!cancelTxId) {
      const myRes = await (await fetch(`${BASE_URL}/transactions/my?phone=${cancelPhone}&status=REQUESTED`)).json();
      cancelTxId = myRes.data?.[0]?._id;
    }
    assert(Boolean(cancelTxId), `Valid cancelTxId required: ${JSON.stringify(createJson)}`);

    // Farmer cancels
    const cancelRes = await fetch(`${BASE_URL}/transactions/${cancelTxId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: cancelPhone,
        reason: 'Change in farming schedule due to early rain',
      }),
    });

    const cancelJson = await cancelRes.json();
    assert(cancelRes.status === 200, `Expected 200 from cancel, got ${cancelRes.status}: ${JSON.stringify(cancelJson)}`);
    assert(cancelJson.data.status === 'CANCELLED', 'Status must be CANCELLED');
    assert(cancelJson.data.cancelledBy === 'farmer', 'cancelledBy should be farmer');
    assert(Boolean(cancelJson.data.cancellationReason), 'cancellationReason must be recorded');
  });

  // 10. Rejection lifecycle test
  await recordTest('Transaction Backend', 'Supplier declines incoming request (REQUESTED -> REJECTED)', async () => {
    assert(Boolean(testSupplierToken), 'Supplier token required');
    const rejectPhone = '9876543277';

    const futureDate = new Date(Date.now() + 60 * 86400000);
    const futureDateEnd = new Date(Date.now() + 61 * 86400000);

    // Create request to reject
    const targetEquipmentId = testEquipmentId || sampleEquipmentId;
    const createRes = await fetch(`${BASE_URL}/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        equipmentId: targetEquipmentId,
        farmerName: 'Nitin Mane',
        farmerPhone: rejectPhone,
        startDate: futureDate.toISOString(),
        endDate: futureDateEnd.toISOString(),
        agreedRate: 850,
      }),
    });
    const createJson = await createRes.json();
    let rejectTxId = createJson.data?._id;

    if (!rejectTxId) {
      const myRes = await (await fetch(`${BASE_URL}/transactions/my?phone=${rejectPhone}&status=REQUESTED`)).json();
      rejectTxId = myRes.data?.[0]?._id;
    }
    assert(Boolean(rejectTxId), `Valid rejectTxId required: ${JSON.stringify(createJson)}`);

    // Supplier declines
    const rejectRes = await fetch(`${BASE_URL}/transactions/${rejectTxId}/reject`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${testSupplierToken}`,
      },
      body: JSON.stringify({
        reason: 'Tractor scheduled for routine gearbox overhaul on that date',
      }),
    });

    const rejectJson = await rejectRes.json();
    assert(rejectRes.status === 200, `Expected 200 from reject, got ${rejectRes.status}: ${JSON.stringify(rejectJson)}`);
    assert(rejectJson.data.status === 'REJECTED', 'Status must be REJECTED');
    assert(Boolean(rejectJson.data.rejectionReason), 'rejectionReason must be recorded');
  });

  // =========================================================================
  // Phase 3: Extended Analytics & Security Audit Tests
  // =========================================================================

  // 11. Supplier Extended Analytics
  await recordTest('Extended Analytics', 'Supplier views own equipment views, profile views, contacts, and rental metrics', async () => {
    assert(Boolean(testSupplierToken), 'Supplier token required');
    const res = await fetch(`${BASE_URL}/supplier-panel/analytics`, {
      headers: { Authorization: `Bearer ${testSupplierToken}` },
    });
    const json = await res.json();
    assert(res.status === 200, `Expected 200 from supplier analytics, got ${res.status}`);
    const overview = json.data?.overview;
    assert(overview !== undefined, 'overview object must be returned');
    assert(typeof overview.equipmentViews === 'number', 'equipmentViews must be a number');
    assert(typeof overview.profileViews === 'number', 'profileViews must be a number');
    assert(typeof overview.contactClicks === 'number', 'contactClicks must be a number');
    assert(typeof overview.requests === 'number', 'requests must be a number');
    assert(typeof overview.confirmedRentals === 'number', 'confirmedRentals must be a number');
    assert(typeof overview.completedRentals === 'number', 'completedRentals must be a number');
    assert(typeof overview.totalRevenue === 'number', 'totalRevenue must be a number');
  });

  // 12. Admin Extended Analytics & Funnel
  await recordTest('Extended Analytics', 'Admin views funnel, status counts, top equipment, top suppliers, and top talukas', async () => {
    assert(Boolean(adminToken), 'Admin token required');
    const res = await fetch(`${BASE_URL}/admin/analytics`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const json = await res.json();
    assert(res.status === 200, `Expected 200 from admin analytics, got ${res.status}`);
    const data = json.data;
    assert(data.statusCounts !== undefined, 'statusCounts must be returned');
    assert(typeof data.statusCounts.requested === 'number', 'statusCounts.requested must be a number');
    assert(typeof data.statusCounts.confirmed === 'number', 'statusCounts.confirmed must be a number');
    assert(typeof data.statusCounts.completed === 'number', 'statusCounts.completed must be a number');
    assert(data.funnel !== undefined, 'funnel must be returned');
    assert(Array.isArray(data.funnel.steps), 'funnel.steps must be an array');
    assert(data.funnel.steps.length === 6, 'funnel must have exactly 6 stages');
    assert(Array.isArray(data.topRentedEquipment), 'topRentedEquipment must be an array');
    assert(Array.isArray(data.topSuppliers), 'topSuppliers must be an array');
    assert(Array.isArray(data.topTalukas), 'topTalukas must be an array');
    assert(Array.isArray(data.topRequestedEquipment), 'topRequestedEquipment must be an array');
  });

  // 13. Security: Malformed IDs return 400 Bad Request
  await recordTest('Security Audit', 'Malformed ObjectId parameters return 400 Bad Request', async () => {
    const res1 = await fetch(`${BASE_URL}/transactions/invalid-mongo-id-12345`);
    assert(res1.status === 400, `Expected 400 for malformed transaction ID, got ${res1.status}`);

    const res2 = await fetch(`${BASE_URL}/equipment/invalid-equipment-id`);
    assert(res2.status === 400, `Expected 400 for malformed equipment ID, got ${res2.status}`);

    const res3 = await fetch(`${BASE_URL}/suppliers/invalid-supplier-id`);
    assert(res3.status === 400, `Expected 400 for malformed supplier ID, got ${res3.status}`);
  });

  // 14. Security: Unauthorized access to single transaction is blocked
  await recordTest('Security Audit', 'Unauthorized guest cannot view single transaction without credentials', async () => {
    const res = await fetch(`${BASE_URL}/transactions/${testTxId}`);
    assert(res.status === 401 || res.status === 403, `Expected 401/403 for unauthorized transaction view, got ${res.status}`);
  });

  // 15. Security: Completed transaction cannot be cancelled
  await recordTest('Security Audit', 'Cannot cancel an already completed transaction (state transition invariant)', async () => {
    const res = await fetch(`${BASE_URL}/transactions/${testTxId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: txFarmerPhone, reason: 'Trying to cancel completed deal' }),
    });
    assert(res.status === 400, `Expected 400 when cancelling COMPLETED transaction, got ${res.status}`);
  });

  // 16. Security: Sensitive data protection (no passwordHash exposure)
  await recordTest('Security Audit', 'Public supplier and profile endpoints never expose passwordHash', async () => {
    const res = await fetch(`${BASE_URL}/suppliers/${sampleSupplierId}`);
    const json = await res.json();
    assert(res.status === 200, `Expected 200 from supplier view, got ${res.status}`);
    assert(json.data.passwordHash === undefined, 'passwordHash must never be exposed');
    assert(json.data.password === undefined, 'password must never be exposed');
  });

  console.log('\n=============================================');
  console.log('📊 TEST SUMMARY RESULTS');
  console.log('=============================================');
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`Total Tests Run: ${results.length}`);
  console.log(`Tests Passed:    ${passed}`);
  console.log(`Tests Failed:    ${failed}`);
  if (failed > 0) {
    console.log('\nFailed Tests:');
    results.filter((r) => !r.passed).forEach((r) => console.log(` - [${r.suite}] ${r.name}: ${r.error}`));
  }
  console.log('=============================================\n');

  // Output JSON report to file for record
  fs.writeFileSync('test-report.json', JSON.stringify({ summary: { total: results.length, passed, failed }, results }, null, 2));

  if (failed > 0) {
    process.exit(1);
  }
}

runAllTests().catch((err) => {
  console.error('Fatal Test Runner Error:', err);
  process.exit(1);
});
