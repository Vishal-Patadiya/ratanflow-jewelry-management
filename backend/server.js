// ============================================================
// FILE: backend/server.js
// Author: Rajveer Bhai
// Role:   Backend Sales Ledger & Database Lead
// Description:
//   Core Express application entry point for RatanFlow ERP.
//   Configures middleware (CORS, JSON parser, request logger),
//   mounts all API route sub-modules, and bootstraps MongoDB with
//   an automatic in-memory fallback (MongoMemoryServer) to ensure
//   the service starts cleanly in environments where a local
//   MongoDB daemon is unavailable.
// Project: RatanFlow – Fine Jewelry Retail & Vault ERP (Sem 4)
// ============================================================

require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

// Route modules — each sub-router is responsible for a single domain
const productRoutes = require('./routes/productRoutes');
const partnerRoutes = require('./routes/partnerRoutes');
const inquiryRoutes = require('./routes/inquiryRoutes');
const saleRoutes    = require('./routes/saleRoutes');
const marketRoutes  = require('./routes/marketRoutes');
const { sendRsvpWhatsAppNotification } = require('./utils/whatsappNotify');

// Fallback seed data consumed by the in-memory bootstrap path
const { sampleProducts, samplePartners, sampleInquiries, sampleSales } = require('./seedData');
const Product = require('./models/Product');
const Partner  = require('./models/Partner');
const Inquiry  = require('./models/Inquiry');
const Sale     = require('./models/Sale');

const app  = express();
const PORT = process.env.PORT || 5000;

// ==========================================
// GLOBAL MIDDLEWARE
// ==========================================

// Allow cross-origin requests from the React dev server (port 5173)
// and any production deployment origin.
app.use(cors());

// Parse incoming JSON request bodies and expose them via req.body.
app.use(express.json());

// Lightweight request logger — outputs method, path, and timestamp
// to stdout for runtime visibility and debugging.
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);
  next();
});

// ==========================================
// API ROUTE REGISTRATION
// ==========================================

// Each domain is handled by a dedicated sub-router, keeping this
// entry point lean and adhering to the Single Responsibility Principle.
app.use('/api/products',      productRoutes);
app.use('/api/partners',      partnerRoutes);
app.use('/api/inquiries',     inquiryRoutes);
app.use('/api/sales',         saleRoutes);
app.use('/api/market-prices', marketRoutes);

app.post('/api/rsvp-notify', async (req, res) => {
  const result = await sendRsvpWhatsAppNotification(req.body || {});
  const statusCode = result.status === 'failed' && result.message ? 400 : 200;
  return res.status(statusCode).json({
    success: result.status === 'sent' || result.status === 'duplicate_skipped',
    notification: result
  });
});

// Health-check endpoint — returns server and database connection status.
// Used by uptime monitors and load balancers to verify service liveness.
app.get('/api/health', (req, res) => {
  res.json({
    status:      'online',
    system:      'RatanFlow - Jewelry Store Management System',
    timestamp:   new Date(),
    mongoStatus: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// Serve pre-built frontend static assets in production deployments.
const path     = require('path');
const distPath = path.join(__dirname, '../frontend/dist');
app.use(express.static(distPath));

// API root — informational response for direct browser access.
app.get('/api', (req, res) => {
  res.send('<h3>✨ RatanFlow API Server is running. Visit <a href="/api/health">/api/health</a> or <a href="/api/products">/api/products</a></h3>');
});

// ==========================================
// DATABASE BOOTSTRAP
// ==========================================

/**
 * Establishes the MongoDB connection before the HTTP server starts accepting
 * traffic. Follows a two-tier strategy:
 *
 * Tier 1 — Primary:  Attempt to connect to the URI defined in MONGO_URI
 *                    (environment variable) with a short selection timeout.
 * Tier 2 — Fallback: If the primary connection fails (e.g., no local daemon
 *                    running), spin up a MongoMemoryServer instance and seed
 *                    it with representative fixture data so the full API
 *                    surface remains functional without external dependencies.
 */
async function startServer() {
  const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ratanflow';

  try {
    console.log(`Attempting connection to MongoDB at: ${MONGO_URI}`);
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 2500
    });
    console.log('✓ Successfully connected to MongoDB Database');
  } catch (err) {
    console.warn('⚠️  Primary MongoDB connection unavailable. Initialising in-memory fallback...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod      = await MongoMemoryServer.create();
      const inMemoryUri = mongod.getUri();
      await mongoose.connect(inMemoryUri);
      console.log('✓ Connected to In-Memory MongoDB Instance at:', inMemoryUri);

      // Populate the ephemeral database with fixture data on first boot.
      const prodCount = await Product.countDocuments();
      if (prodCount === 0) {
        await Product.insertMany(sampleProducts);
        await Partner.insertMany(samplePartners);
        await Inquiry.insertMany(sampleInquiries);
        await Sale.insertMany(sampleSales);
        console.log('✓ In-memory database seeded with fixture data.');
      }
    } catch (memErr) {
      console.error('Fatal: Could not initialise database fallback:', memErr.message);
    }
  }

  // Bind HTTP listener after the database layer is ready.
  app.listen(PORT, () => {
    console.log(`\n======================================================`);
    console.log(`  💎 RATANFLOW BACKEND SERVER ACTIVE`);
    console.log(`  📡 Listening on: http://localhost:${PORT}`);
    console.log(`  📦 Products  API: http://localhost:${PORT}/api/products`);
    console.log(`  👥 Partners  API: http://localhost:${PORT}/api/partners`);
    console.log(`  📋 Inquiries API: http://localhost:${PORT}/api/inquiries`);
    console.log(`======================================================\n`);
  });
}

startServer();
