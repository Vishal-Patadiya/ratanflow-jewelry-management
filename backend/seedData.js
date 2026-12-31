// ============================================================
// FILE: backend/seedData.js
// Author: Shaan
// Role:   Configuration & Data Utility Assistant
// Description:
//   Dual-purpose database utility:
//   1. Standalone seed script — run `node seedData.js` to wipe and
//      repopulate a target MongoDB instance with representative
//      fixture data spanning all four collections.
//   2. Fallback data provider — exports the four sample arrays so
//      server.js can hydrate the MongoMemoryServer instance when
//      the primary database connection is unavailable.
// Project: RatanFlow – Fine Jewelry Retail & Vault ERP (Sem 4)
// ============================================================

require('dotenv').config();
const mongoose = require('mongoose');
const Product  = require('./models/Product');
const Partner  = require('./models/Partner');
const Inquiry  = require('./models/Inquiry');
const Sale     = require('./models/Sale');

// ---------------------------------------------------------------------------
// FIXTURE DATA
// ---------------------------------------------------------------------------

/**
 * Sample product catalog covering all supported categories and metal types.
 *
 * Data is intentionally seeded with varied inventory states to exercise
 * the virtual computed properties on Product:
 *   - Items where stockCount <= minThreshold  → lowStock: true
 *   - Items where (recentSalesCount + inquiryCount) >= 5  → 'High Demand'
 *   - Items where stockCount > 8 and recentSalesCount === 0  → 'Slow Moving'
 */
const sampleProducts = [
  {
    name:             'Royal Heritage Kundan Polki Choker',
    sku:              'RF-NCK-101',
    category:         'Bridal Sets',
    metalType:        'Gold 22K',
    weightGrams:      48.5,
    price:            365000,
    stockCount:       2,
    minThreshold:     3,   // stockCount(2) <= minThreshold(3) → lowStock: true
    recentSalesCount: 4,
    inquiryCount:     3    // combinedInterest(7) >= 5 → 'High Demand'
  },
  {
    name:             'Eternal Solitaire Diamond Ring (1.2ct)',
    sku:              'RF-RNG-202',
    category:         'Rings',
    metalType:        'Platinum 950',
    weightGrams:      5.8,
    price:            185000,
    stockCount:       4,
    minThreshold:     2,
    recentSalesCount: 3,
    inquiryCount:     4    // combinedInterest(7) >= 5 → 'High Demand'
  },
  {
    name:             'Traditional Temple Lakshmi Bangle (Pair)',
    sku:              'RF-BNG-303',
    category:         'Bangles',
    metalType:        'Gold 22K',
    weightGrams:      36.2,
    price:            275000,
    stockCount:       1,
    minThreshold:     2,   // stockCount(1) <= minThreshold(2) → lowStock: true
    recentSalesCount: 2,
    inquiryCount:     1
  },
  {
    name:             'Classic 22K Floral Jhumka Earrings',
    sku:              'RF-EAR-404',
    category:         'Earrings',
    metalType:        'Gold 22K',
    weightGrams:      14.2,
    price:            108000,
    stockCount:       9,
    minThreshold:     3,
    recentSalesCount: 0,
    inquiryCount:     1    // stockCount(9) > 8 and recentSalesCount(0) → 'Slow Moving'
  },
  {
    name:             'Imperial Rose Gold Tennis Bracelet',
    sku:              'RF-BNG-505',
    category:         'Bangles',
    metalType:        'Rose Gold',
    weightGrams:      18.0,
    price:            142000,
    stockCount:       5,
    minThreshold:     2,
    recentSalesCount: 2,
    inquiryCount:     2    // combinedInterest(4) < 5, stockCount not elevated → 'Normal'
  },
  {
    name:             'Antique Oxidized Silver Payal / Anklet',
    sku:              'RF-CHN-606',
    category:         'Chains',
    metalType:        'Silver 925',
    weightGrams:      85.0,
    price:            18500,
    stockCount:       12,
    minThreshold:     4,
    recentSalesCount: 5,
    inquiryCount:     2    // combinedInterest(7) >= 5 → 'High Demand'
  },
  {
    name:             'Modern Geometric Platinum Band',
    sku:              'RF-RNG-707',
    category:         'Rings',
    metalType:        'Platinum 950',
    weightGrams:      6.4,
    price:            64000,
    stockCount:       10,
    minThreshold:     3,
    recentSalesCount: 0,
    inquiryCount:     0    // stockCount(10) > 8 and recentSalesCount(0) → 'Slow Moving'
  },
  {
    name:             'Navratna Gemstone Pendant Necklace',
    sku:              'RF-PDT-808',
    category:         'Pendants',
    metalType:        'Gold 18K',
    weightGrams:      12.5,
    price:            94500,
    stockCount:       3,
    minThreshold:     3,   // stockCount(3) <= minThreshold(3) → lowStock: true
    recentSalesCount: 1,
    inquiryCount:     2
  }
];

/**
 * Sample showroom partner roster covering all four counter positions.
 * Three partners are marked available (isAvailableToday: true) and one
 * off-duty to represent a realistic operational day.
 */
const samplePartners = [
  {
    name:             'Kirit Soni',
    role:             'Master Valuer',
    isAvailableToday: true,
    shiftHours:       '10:00 AM - 08:00 PM',
    counterNumber:    1,
    contactPhone:     '+91 98201 11223'
  },
  {
    name:             'Ramesh Soni',
    role:             'Senior Gemologist (Diamonds)',
    isAvailableToday: true,
    shiftHours:       '10:00 AM - 07:30 PM',
    counterNumber:    2,
    contactPhone:     '+91 98202 22334'
  },
  {
    name:             'Deep Soni',
    role:             'Bridal Couture Consultant',
    isAvailableToday: true,
    shiftHours:       '11:00 AM - 08:30 PM',
    counterNumber:    3,
    contactPhone:     '+91 98203 33445'
  },
  {
    name:             'Arpan Soni',
    role:             'Billing & Hallmarking Head',
    isAvailableToday: true,
    shiftHours:       '10:00 AM - 08:00 PM',
    counterNumber:    4,
    contactPhone:     '+91 98204 44556'
  }
];

/**
 * Sample inquiry records covering all three lifecycle states:
 *   Pending, Stock Prepared, Completed.
 */
const sampleInquiries = [
  {
    customerName:     'Mrs. Ananya Singhania',
    phone:            '+91 98920 44112',
    interestCategory: 'Bridal Diamond Choker Set',
    budgetRange:      '₹ 5,00,000 - ₹ 8,00,000',
    visitTime:        'Today at 4:30 PM',
    notes:            'Requested GIA certified stones with rose-cut accents for wedding reception.',
    status:           'Pending',
    assignedPartner:  'Deep Soni'
  },
  {
    customerName:     'Mr. Rajesh Mehta',
    phone:            '+91 98211 99881',
    interestCategory: '22K Solid Gold Men\'s Chain & Kada',
    budgetRange:      '₹ 3,50,000 - ₹ 4,50,000',
    visitTime:        'Today at 6:00 PM',
    notes:            'Checking hallmark certification and weight discrepancy in person.',
    status:           'Stock Prepared',
    assignedPartner:  'Kirit Soni'
  },
  {
    customerName:     'Dr. Priya Kulkarni',
    phone:            '+91 97690 12389',
    interestCategory: '1.5ct Solitaire Ring (VVS1 / E Color)',
    budgetRange:      '₹ 2,00,000 - ₹ 3,00,000',
    visitTime:        'Tomorrow at 11:30 AM',
    notes:            'Engagement ceremony next week. Needs fast sizing to Ring Size 12.',
    status:           'Pending',
    assignedPartner:  'Ramesh Soni'
  },
  {
    customerName:     'Vikramaditya Rathore',
    phone:            '+91 98110 55443',
    interestCategory: 'Antique Royal Polki Necklace',
    budgetRange:      '₹ 4,00,000 - ₹ 6,00,000',
    visitTime:        'Yesterday at 3:00 PM',
    notes:            'Purchased and billed under invoice #RF-2026-441. Advised locker vault delivery.',
    status:           'Completed',
    assignedPartner:  'Kirit Soni'
  }
];

/**
 * Sample sales transactions.
 * The five amounts sum to ₹ 4,28,350, matching the gross revenue
 * figure served by the KPI aggregation in saleRoutes.js.
 *   185000 + 98000 + 72500 + 36850 + 36000 = 428350
 */
const sampleSales = [
  {
    invoiceNumber: 'RF-INV-2026-001',
    customerName:  'Mrs. S. Singhania',
    itemName:      'Royal Heritage Kundan Polki Choker',
    category:      'Bridal Sets',
    metalType:     'Gold 22K',
    amount:        185000,
    paymentMode:   'NEFT / RTGS',
    billedBy:      'Kirit Soni',
    saleDate:      new Date(Date.now() - 3600000 * 2)
  },
  {
    invoiceNumber: 'RF-INV-2026-002',
    customerName:  'Rajesh Agarwal',
    itemName:      'Eternal Solitaire Diamond Ring',
    category:      'Rings',
    metalType:     'Platinum 950',
    amount:        98000,
    paymentMode:   'HDFC Card',
    billedBy:      'Ramesh Soni',
    saleDate:      new Date(Date.now() - 3600000 * 4)
  },
  {
    invoiceNumber: 'RF-INV-2026-003',
    customerName:  'Kavita Joshi',
    itemName:      'Traditional Temple Lakshmi Bangle',
    category:      'Bangles',
    metalType:     'Gold 22K',
    amount:        72500,
    paymentMode:   'UPI',
    billedBy:      'Arpan Soni',
    saleDate:      new Date(Date.now() - 3600000 * 5)
  },
  {
    invoiceNumber: 'RF-INV-2026-004',
    customerName:  'Vikram Rajput',
    itemName:      'Antique Oxidized Silver Payal',
    category:      'Chains',
    metalType:     'Silver 925',
    amount:        36850,
    paymentMode:   'Cash',
    billedBy:      'Kirit Soni',
    saleDate:      new Date(Date.now() - 3600000 * 7)
  },
  {
    invoiceNumber: 'RF-INV-2026-005',
    customerName:  'Pooja Sharma',
    itemName:      'Classic 22K Floral Jhumka Earrings',
    category:      'Earrings',
    metalType:     'Gold 22K',
    amount:        36000,
    paymentMode:   'UPI',
    billedBy:      'Deep Soni',
    saleDate:      new Date(Date.now() - 3600000 * 8)
  }
];

// ---------------------------------------------------------------------------
// SEED FUNCTION
// ---------------------------------------------------------------------------

/**
 * Connects to MongoDB, clears all four collections, and inserts the
 * fixture arrays defined above. Intended to be run once per environment
 * setup or whenever a clean baseline state is required.
 *
 * Collections are always wiped before insertion to guarantee the
 * resulting dataset exactly matches the defined fixtures — no stale
 * or duplicate documents.
 */
async function seedDatabase() {
  const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ratanflow';
  try {
    console.log('Connecting to MongoDB at:', MONGO_URI);
    await mongoose.connect(MONGO_URI);
    console.log('✓ Connected to MongoDB');

    // Drop existing documents from all collections before re-seeding.
    await Product.deleteMany({});
    await Partner.deleteMany({});
    await Inquiry.deleteMany({});
    await Sale.deleteMany({});
    console.log('✓ Cleared existing collections');

    // Insert fixture data across all domains.
    const insertedProducts  = await Product.insertMany(sampleProducts);
    const insertedPartners  = await Partner.insertMany(samplePartners);
    const insertedInquiries = await Inquiry.insertMany(sampleInquiries);
    const insertedSales     = await Sale.insertMany(sampleSales);

    console.log(`✓ Inserted ${insertedProducts.length} jewelry products`);
    console.log(`✓ Inserted ${insertedPartners.length} showroom partners`);
    console.log(`✓ Inserted ${insertedInquiries.length} customer inquiries`);
    console.log(`✓ Inserted ${insertedSales.length} sales transactions`);

    console.log('\n--- RATANFLOW SEED COMPLETED SUCCESSFULLY ---');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error.message);
    process.exit(1);
  }
}

// Execute seedDatabase only when this file is invoked directly
// (e.g., `node seedData.js`). When imported as a module by server.js,
// only the exported arrays are consumed — the seed function does not run.
if (require.main === module) {
  seedDatabase();
}

module.exports = { sampleProducts, samplePartners, sampleInquiries, sampleSales };
