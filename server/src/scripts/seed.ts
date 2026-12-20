import mongoose from 'mongoose';
import { config } from '../config/index.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';

// Import Models
import { Admin } from '../models/Admin.js';
import { Location } from '../models/Location.js';
import { EquipmentCategory } from '../models/EquipmentCategory.js';
import { Supplier } from '../models/Supplier.js';
import { Equipment } from '../models/Equipment.js';

const SATARA_TALUKAS = [
  { taluka: 'Satara', en: 'Satara', mr: 'सातारा', hi: 'सतारा', coords: [74.0183, 17.6805] },
  { taluka: 'Karad', en: 'Karad', mr: 'कराड', hi: 'कराड', coords: [74.1832, 17.2862] },
  { taluka: 'Patan', en: 'Patan', mr: 'पाटण', hi: 'पाटन', coords: [73.8963, 17.3752] },
  { taluka: 'Koregaon', en: 'Koregaon', mr: 'कोरेगाव', hi: 'कोरेगांव', coords: [74.1836, 17.6913] },
  { taluka: 'Wai', en: 'Wai', mr: 'वाई', hi: 'वाई', coords: [73.8936, 17.9534] },
  { taluka: 'Phaltan', en: 'Phaltan', mr: 'फलटण', hi: 'फलटन', coords: [74.4319, 17.9830] },
  { taluka: 'Khandala', en: 'Khandala', mr: 'खंडाळा', hi: 'खंडाला', coords: [74.3358, 18.0633] },
  { taluka: 'Man', en: 'Man', mr: 'माण', hi: 'माण', coords: [74.4856, 17.5432] },
  { taluka: 'Khatav', en: 'Khatav', mr: 'खटाव', hi: 'खटाव', coords: [74.3547, 17.4737] },
  { taluka: 'Jaoli', en: 'Jaoli', mr: 'जावळी', hi: 'जावली', coords: [73.7621, 17.7644] },
  { taluka: 'Mahabaleshwar', en: 'Mahabaleshwar', mr: 'महाबळेश्वर', hi: 'महाबलेश्वर', coords: [73.6584, 17.9237] },
];

const TALUKA_VILLAGES: Record<string, Array<{ en: string; mr: string; hi: string }>> = {
  Satara: [
    { en: 'Limb', mr: 'लिंब', hi: 'लिंब' },
    { en: 'Nagthane', mr: 'नागठाणे', hi: 'नागठाणे' },
    { en: 'Khed', mr: 'खेड', hi: 'खेड' },
    { en: 'Borgaon', mr: 'बोरगाव', hi: 'बोरगांव' },
    { en: 'Varye', mr: 'वर्ये', hi: 'वर्ये' },
    { en: 'Kanher', mr: 'कन्हेर', hi: 'कन्हेर' },
    { en: 'Atit', mr: 'अतीत', hi: 'अतीत' },
  ],
  Karad: [
    { en: 'Ogalewadi', mr: 'ओगलेवाडी', hi: 'ओगलेवाड़ी' },
    { en: 'Masur', mr: 'मसूर', hi: 'मसूर' },
    { en: 'Umbraj', mr: 'उंब्रज', hi: 'उंब्रज' },
    { en: 'Kale', mr: 'काले', hi: 'काले' },
    { en: 'Malkapur', mr: 'मलकापूर', hi: 'मलकापुर' },
    { en: 'Ond', mr: 'ओंड', hi: 'ओंड' },
    { en: 'Kole', mr: 'कोळे', hi: 'कोले' },
  ],
  Patan: [
    { en: 'Dhebewadi', mr: 'ढेबेवाडी', hi: 'ढेबेवाड़ी' },
    { en: 'Tarale', mr: 'तारळे', hi: 'तारले' },
    { en: 'Helwak', mr: 'हेळवाक', hi: 'हेलवाक' },
    { en: 'Marul Haveli', mr: 'मरुळ हवेली', hi: 'मरुल हवेली' },
    { en: 'Chaphal', mr: 'चाफळ', hi: 'चाफल' },
    { en: 'Malharpeth', mr: 'मल्हारपेठ', hi: 'मल्हारपेठ' },
  ],
  Koregaon: [
    { en: 'Rahimatpur', mr: 'रहिमतपूर', hi: 'रहिमतपुर' },
    { en: 'Pusegaon', mr: 'पुसेगाव', hi: 'पुसेगांव' },
    { en: 'Kinhai', mr: 'किन्हई', hi: 'किन्हई' },
    { en: 'Lhasurne', mr: 'ल्हासुर्णे', hi: 'ल्हासुर्णे' },
    { en: 'Wathar Station', mr: 'वाठार स्टेशन', hi: 'वाठार स्टेशन' },
    { en: 'Targaon', mr: 'तारगाव', hi: 'तारगांव' },
  ],
  Wai: [
    { en: 'Bhuinj', mr: 'भुईंज', hi: 'भुईंज' },
    { en: 'Pachwad', mr: 'पाचवड', hi: 'पाचवड' },
    { en: 'Menavali', mr: 'मेणवली', hi: 'मेणवली' },
    { en: 'Bavdhan', mr: 'बावधन', hi: 'बावधन' },
    { en: 'Ozarde', mr: 'ओझर्डे', hi: 'ओझर्डे' },
    { en: 'Jor', mr: 'जोर', hi: 'जोर' },
  ],
  Phaltan: [
    { en: 'Lonand', mr: 'लोणंद', hi: 'लोणंद' },
    { en: 'Barad', mr: 'बरड', hi: 'बरड' },
    { en: 'Taradgaon', mr: 'तरडगाव', hi: 'तरडगांव' },
    { en: 'Sakharwadi', mr: 'साखरवाडी', hi: 'साखरवाड़ी' },
    { en: 'Nimbhore', mr: 'निंभोरे', hi: 'निंभोरे' },
    { en: 'Wathar Nimbalkar', mr: 'वाठार निंबाळकर', hi: 'वाठार निंबालकर' },
  ],
  Khandala: [
    { en: 'Shirwal', mr: 'शिरवळ', hi: 'शिरवल' },
    { en: 'Bavda', mr: 'बावडा', hi: 'बावड़ा' },
    { en: 'Wing', mr: 'विंग', hi: 'विंग' },
    { en: 'Kesurdi', mr: 'केसुर्डी', hi: 'केसुर्डी' },
    { en: 'Naigaon', mr: 'नायगाव', hi: 'नायगांव' },
    { en: 'Padali', mr: 'पाडळी', hi: 'पाडली' },
  ],
  Man: [
    { en: 'Dahiwadi', mr: 'दहिवडी', hi: 'दहिवड़ी' },
    { en: 'Mhaswad', mr: 'म्हसवड', hi: 'म्हसवड' },
    { en: 'Gondawale Budruk', mr: 'गोंदवले बुद्रुक', hi: 'गोंदवले बुद्रुक' },
    { en: 'Pingali', mr: 'पिंगळी', hi: 'पिंगली' },
    { en: 'Bidal', mr: 'बिदाल', hi: 'बिदाल' },
    { en: 'Kukudwad', mr: 'कुकुडवाड', hi: 'कुकुडवाड' },
  ],
  Khatav: [
    { en: 'Vaduj', mr: 'वडूज', hi: 'वडूज' },
    { en: 'Mayani', mr: 'मायणी', hi: 'मायनी' },
    { en: 'Aundh', mr: 'औंध', hi: 'औंध' },
    { en: 'Khatav', mr: 'खटाव', hi: 'खटाव' },
    { en: 'Nimsod', mr: 'निमसोड', hi: 'निमसोड' },
    { en: 'Budh', mr: 'बुध', hi: 'बुध' },
  ],
  Jaoli: [
    { en: 'Medha', mr: 'मेढा', hi: 'मेढा' },
    { en: 'Kudal', mr: 'कुडाळ', hi: 'कुडाल' },
    { en: 'Humgaon', mr: 'हुमगाव', hi: 'हुमगांव' },
    { en: 'Bamnod', mr: 'बामणोली', hi: 'बामनोली' },
    { en: 'Keleghar', mr: 'केळेघर', hi: 'केलेघर' },
    { en: 'Moleshwar', mr: 'मोळेश्वर', hi: 'मोलेश्वर' },
  ],
  Mahabaleshwar: [
    { en: 'Panchgani', mr: 'पाचगणी', hi: 'पंचगनी' },
    { en: 'Tapola', mr: 'तापोळा', hi: 'तापोला' },
    { en: 'Bhilar', mr: 'भिलार', hi: 'भिलार' },
    { en: 'Metgutad', mr: 'मेटगुताड', hi: 'मेटगुताड' },
    { en: 'Kshetra Mahabaleshwar', mr: 'क्षेत्र महाबळेश्वर', hi: 'क्षेत्र महाबलेश्वर' },
    { en: 'Godavali', mr: 'गोडावली', hi: 'गोडावली' },
  ],
};

const CATEGORIES = [
  { slug: 'tractors', icon: 'Tractor', sortOrder: 1, en: 'Tractors', mr: 'ट्रॅक्टर', hi: 'ट्रैक्टर' },
  { slug: 'rotavators', icon: 'Cog', sortOrder: 2, en: 'Rotavators', mr: 'रोटावेटर', hi: 'रोटावेटर' },
  { slug: 'harvesters', icon: 'Wheat', sortOrder: 3, en: 'Harvesters', mr: 'हार्वेस्टर', hi: 'हार्वेस्टर' },
  { slug: 'power-tillers', icon: 'Flame', sortOrder: 4, en: 'Power Tillers', mr: 'पॉवर टिलर', hi: 'पावर टिलर' },
  { slug: 'seed-drills', icon: 'Sprout', sortOrder: 5, en: 'Seed Drills', mr: 'पेरणी यंत्र', hi: 'सीड ड्रिल' },
  { slug: 'sprayers', icon: 'Droplets', sortOrder: 6, en: 'Sprayers', mr: 'फवारणी यंत्र', hi: 'स्प्रेयर' },
];

async function seedDatabase() {
  if (config.isProduction()) {
    console.error('❌ Refusing to run seed script in production mode.');
    process.exit(1);
  }
  try {
    await connectDatabase();
    console.log('🌱 Starting database seeding...\n');

    // ==========================================
    // 1. Clear Existing Dummy Data (Optional, but safe for initial seed)
    // ==========================================
    console.log('🧹 Clearing existing seed data...');
    await Admin.deleteMany({ email: config.admin.email });
    // In a real scenario, we might not want to delete everything, but for this clean seed:
    await Equipment.deleteMany({});
    await Supplier.deleteMany({});
    await EquipmentCategory.deleteMany({});
    await Location.deleteMany({});
    console.log('✅ Existing data cleared.\n');

    // ==========================================
    // 2. Seed Admin
    // ==========================================
    console.log('👤 Seeding Admin...');
    await Admin.create({
      name: config.admin.name,
      email: config.admin.email,
      passwordHash: config.admin.password, // Hook will hash it
      role: 'super_admin',
    });
    console.log(`✅ Admin created: ${config.admin.email}\n`);

    // ==========================================
    // 3. Seed Categories
    // ==========================================
    console.log('📁 Seeding Equipment Categories...');
    const categoryDocs = await EquipmentCategory.insertMany(
      CATEGORIES.map(cat => ({
        name: { en: cat.en, mr: cat.mr, hi: cat.hi },
        slug: cat.slug,
        icon: cat.icon,
        sortOrder: cat.sortOrder,
      }))
    );
    console.log(`✅ Seeded ${categoryDocs.length} categories.\n`);

    // Map for easy reference
    const categoryMap = categoryDocs.reduce((acc, cat) => {
      acc[cat.slug] = cat._id;
      return acc;
    }, {} as Record<string, mongoose.Types.ObjectId>);

    // ==========================================
    // 4. Seed Locations (Talukas & Example Villages)
    // ==========================================
    console.log('📍 Seeding Locations (Talukas & Villages)...');
    
    const talukaDocs = [];
    const villageDocs = [];

    for (const t of SATARA_TALUKAS) {
      // Add Taluka
      const taluka = await Location.create({
        state: 'Maharashtra',
        district: 'Satara',
        taluka: t.taluka,
        talukaName: { en: t.en, mr: t.mr, hi: t.hi },
        type: 'taluka',
        coordinates: { type: 'Point', coordinates: t.coords },
      });
      talukaDocs.push(taluka);

      // Add real villages per Taluka with slight coordinate offsets
      const villagesForTaluka = TALUKA_VILLAGES[t.taluka] || [];
      for (const v of villagesForTaluka) {
        const vLng = t.coords[0]! + (Math.random() * 0.05 - 0.025);
        const vLat = t.coords[1]! + (Math.random() * 0.05 - 0.025);

        const village = await Location.create({
          state: 'Maharashtra',
          district: 'Satara',
          taluka: t.taluka,
          talukaName: { en: t.en, mr: t.mr, hi: t.hi },
          village: v.en,
          villageName: {
            en: v.en,
            mr: v.mr,
            hi: v.hi,
          },
          type: 'village',
          coordinates: { type: 'Point', coordinates: [vLng, vLat] },
        });
        villageDocs.push(village);
      }
    }
    console.log(`✅ Seeded ${talukaDocs.length} Talukas and ${villageDocs.length} Villages.\n`);

    // ==========================================
    // 5. Seed Suppliers
    // ==========================================
    console.log('🚜 Seeding Suppliers...');
    // Pick random villages for suppliers
    const s1Village = villageDocs[0]!;
    const s2Village = villageDocs[2]!;

    const t1 = talukaDocs.find(t => t.taluka === s1Village.taluka);
    const supplier1 = await Supplier.create({
      supplierName: 'AgroTech Equipment Hub',
      ownerName: 'Ramesh Patil',
      phone: '9876543210',
      address: { line1: 'Near Market Yard, Satara' },
      village: s1Village._id,
      taluka: t1?._id,
      district: 'Satara',
      state: 'Maharashtra',
      location: s1Village.coordinates,
      verified: true,
    });

    const t2 = talukaDocs.find(t => t.taluka === s2Village.taluka);
    const supplier2 = await Supplier.create({
      supplierName: 'Kisan Mitra Rentals',
      ownerName: 'Suresh Deshmukh',
      phone: '9876543211',
      address: { line1: 'Opposite Gram Panchayat, Karad' },
      village: s2Village._id,
      taluka: t2?._id,
      district: 'Satara',
      state: 'Maharashtra',
      location: s2Village.coordinates,
      verified: true,
    });

    console.log(`✅ Seeded 2 Dummy Suppliers.\n`);

    // ==========================================
    // 6. Seed Equipment
    // ==========================================
    console.log('⚙️ Seeding Equipment...');
    
    await Equipment.create([
      {
        supplierId: supplier1._id,
        name: { en: 'Mahindra 575 DI Tractor', mr: 'महिंद्रा 575 DI ट्रॅक्टर', hi: 'महिंद्रा 575 DI ट्रैक्टर' },
        categoryId: categoryMap['tractors'],
        brand: 'Mahindra',
        images: ['/images/equipment/mahindra-tractor.jpg'],
        description: { en: '45 HP Tractor, good condition.', mr: '45 HP ट्रॅक्टर, उत्तम स्थितीत.', hi: '45 HP ट्रैक्टर, अच्छी स्थिति में.' },
        specifications: [{ key: 'HP', value: '45' }],
        pricingType: 'per_hour',
        estimatedPrice: { min: 800, max: 1000, currency: 'INR' },
        keywords: ['tractor', 'mahindra', 'ट्रॅक्टर', 'ट्रैक्टर'],
      },
      {
        supplierId: supplier1._id,
        name: { en: 'Shaktiman Rotavator', mr: 'शक्तिमान रोटावेटर', hi: 'शक्तिमान रोटावेटर' },
        categoryId: categoryMap['rotavators'],
        brand: 'Shaktiman',
        images: ['/images/equipment/shaktiman-rotavator.jpg'],
        description: { en: '6 feet rotavator.', mr: '6 फूट रोटावेटर.', hi: '6 फीट रोटावेटर.' },
        specifications: [{ key: 'Width', value: '6 feet' }],
        pricingType: 'per_acre',
        estimatedPrice: { min: 1200, max: 1500, currency: 'INR' },
        keywords: ['rotavator', 'shaktiman', 'रोटावेटर'],
      },
      {
        supplierId: supplier2._id,
        name: { en: 'Swaraj 744 FE Tractor', mr: 'स्वराज 744 FE ट्रॅक्टर', hi: 'स्वराज 744 FE ट्रैक्टर' },
        categoryId: categoryMap['tractors'],
        brand: 'Swaraj',
        images: ['/images/equipment/swaraj-tractor.jpg'],
        specifications: [{ key: 'HP', value: '48' }],
        pricingType: 'per_hour',
        estimatedPrice: { min: 850, max: 950, currency: 'INR' },
        availability: 'available',
        keywords: ['tractor', 'swaraj', 'ट्रॅक्टर', 'ट्रैक्टर'],
      },
      {
        supplierId: supplier1._id,
        name: { en: 'Kubota Combine Harvester', mr: 'कुबोटा कंबाईन हार्वेस्टर', hi: 'कुबोटा कंबाइन हार्वेस्टर' },
        categoryId: categoryMap['harvesters'],
        brand: 'Kubota',
        images: ['/images/equipment/kubota-harvester.jpg'],
        description: { en: 'Paddy & Soybean harvester with operator.', mr: 'भात आणि सोयाबीन काढणी यंत्र, ऑपरेटरसह.', hi: 'धान और सोयाबीन कटाई मशीन, ऑपरेटर के साथ.' },
        specifications: [{ key: 'Cutter Width', value: '4 feet' }, { key: 'Power', value: '68 HP' }],
        pricingType: 'per_acre',
        estimatedPrice: { min: 2500, max: 3000, currency: 'INR' },
        availability: 'available',
        keywords: ['harvester', 'kubota', 'हार्वेस्टर', 'काढणी यंत्र'],
      },
      {
        supplierId: supplier2._id,
        name: { en: 'VST Shakti 130DI Power Tiller', mr: 'व्हीएसटी शक्ती १३० डीआय पॉवर टिलर', hi: 'वीएसटी शक्ति 130 डीआई पावर टिलर' },
        categoryId: categoryMap['power-tillers'],
        brand: 'VST Shakti',
        images: ['/images/equipment/vst-power-tiller.jpg'],
        description: { en: '13 HP power tiller suitable for sugarcane and horticulture.', mr: '१३ HP पॉवर टिलर, ऊस आणि बागायती शेतीसाठी योग्य.', hi: '13 HP पावर टिलर, गन्ना और बागवानी के लिए उत्तम.' },
        specifications: [{ key: 'Power', value: '13 HP' }],
        pricingType: 'per_day',
        estimatedPrice: { min: 1000, max: 1200, currency: 'INR' },
        availability: 'available',
        keywords: ['power tiller', 'vst', 'पॉवर टिलर', 'टिलर'],
      },
      {
        supplierId: supplier1._id,
        name: { en: 'Automatic 9-Tyne Seed Drill', mr: 'ऑटोमॅटिक ९ फणी पेरणी यंत्र', hi: 'स्वचालित 9 फन सीड ड्रिल' },
        categoryId: categoryMap['seed-drills'],
        brand: 'KrushiUdyog',
        images: ['/images/equipment/seed-drill.jpg'],
        description: { en: 'Dual box for seed and fertilizer sowing.', mr: 'बियाणे आणि खत एकाच वेळी पेरणी करणारी यंत्रणा.', hi: 'बीज और खाद एक साथ बुवाई करने वाली मशीन.' },
        specifications: [{ key: 'Tynes', value: '9' }],
        pricingType: 'per_acre',
        estimatedPrice: { min: 600, max: 800, currency: 'INR' },
        availability: 'available',
        keywords: ['seed drill', 'पेरणी यंत्र', 'सीड ड्रिल'],
      },
      {
        supplierId: supplier2._id,
        name: { en: 'Mitra Tractor-Mounted Boom Sprayer', mr: 'मित्रा ट्रॅक्टर माउंटेड बूम स्प्रेयर', hi: 'मित्रा ट्रैक्टर माउंटेड बूम स्प्रेयर' },
        categoryId: categoryMap['sprayers'],
        brand: 'Mitra',
        images: ['/images/equipment/boom-sprayer.jpg'],
        description: { en: '600 Litre tank boom sprayer for high-speed crop protection.', mr: '६०० लिटर टाकी, फळबागा आणि पिकांच्या जलद फवारणीसाठी.', hi: '600 लीटर टैंक, फसलों और बागों के त्वरित छिड़काव के लिए.' },
        specifications: [{ key: 'Tank Capacity', value: '600 L' }],
        pricingType: 'per_acre',
        estimatedPrice: { min: 450, max: 600, currency: 'INR' },
        availability: 'available',
        keywords: ['sprayer', 'boom sprayer', 'फवारणी यंत्र', 'स्प्रेयर'],
      }
    ]);

    console.log(`✅ Seeded Dummy Equipment.\n`);
    console.log('🎉 Seeding completed successfully!');

  } catch (error) {
    console.error('❌ Error during seeding:', error);
  } finally {
    await disconnectDatabase();
  }
}

// Execute if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase();
}
