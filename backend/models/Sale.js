// ============================================================
// FILE: backend/models/Sale.js
// Author: Rajveer Bhai
// Role:   Backend Sales Ledger & Database Lead
// Description:
//   Mongoose schema for jewelry sales transactions. Each document
//   represents a single completed invoice and carries the fields
//   required for revenue aggregation, per-category performance
//   reporting, and staff billing attribution.
// Project: RatanFlow – Fine Jewelry Retail & Vault ERP (Sem 4)
// ============================================================

const mongoose = require('mongoose');

/**
 * Sale schema representing one completed billing transaction.
 *
 * Key design decisions:
 *  - `invoiceNumber` carries a unique index to prevent duplicate
 *    invoice records under concurrent write conditions.
 *  - `category` and `paymentMode` are enum-constrained to ensure
 *    aggregation queries (group-by category, group-by payment type)
 *    operate on a consistent, normalised value set.
 *  - `saleDate` defaults to `Date.now` (function reference, not
 *    invocation) so each document captures the actual insertion
 *    timestamp rather than the module load time.
 *  - `billedBy` records the staff member who processed the
 *    transaction, enabling per-associate performance reporting.
 */
const saleSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type:     String,
      required: true,
      unique:   true,
      trim:     true
    },
    customerName: {
      type:     String,
      required: true,
      trim:     true
    },
    itemName: {
      type:     String,
      required: true
    },
    category: {
      type:     String,
      required: true,
      enum:     ['Rings', 'Necklaces', 'Bangles', 'Earrings', 'Chains', 'Pendants', 'Bridal Sets']
    },
    metalType: {
      type:     String,
      required: true
    },
    amount: {
      type:     Number,
      required: true,
      min:      0
    },
    paymentMode: {
      type:    String,
      enum:    ['NEFT / RTGS', 'HDFC Card', 'UPI', 'Cash', 'Split Payment'],
      default: 'UPI'
    },
    billedBy: {
      type:    String,
      default: 'Kirit Soni'
    },
    saleDate: {
      type:    Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Sale', saleSchema);
