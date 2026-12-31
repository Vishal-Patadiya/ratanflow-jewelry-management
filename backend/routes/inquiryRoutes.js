// ============================================================
// FILE: backend/routes/inquiryRoutes.js
// Author: Dipu Singh
// Role:   Full-Stack Workflow & Integration Developer
// Description:
//   Express sub-router managing the VIP customer appointment
//   lifecycle. Exposes 4 endpoints:
//     GET    /api/inquiries             - list all + status counts
//     POST   /api/inquiries             - register new appointment
//     PATCH  /api/inquiries/:id/status  - advance lifecycle state
//     DELETE /api/inquiries/:id         - remove record
// Project: RatanFlow – Fine Jewelry Retail & Vault ERP (Sem 4)
// ============================================================

const express = require('express');
const router  = express.Router();
const Inquiry = require('../models/Inquiry');
const { sendRsvpWhatsAppNotification } = require('../utils/whatsappNotify');

// ==========================================
// GET /  —  APPOINTMENT QUEUE + STATUS COUNTS
// ==========================================

/**
 * Returns all inquiry records sorted by creation date (newest first)
 * along with a metrics object containing per-status counts:
 *   pendingCount, preparedCount, completedCount.
 *
 * The counts are pre-computed server-side so the admin dashboard
 * can render status badges without iterating the full array on the
 * client.
 */
router.get('/', async (req, res) => {
  try {
    const inquiries     = await Inquiry.find().sort({ createdAt: -1 });
    const pendingCount  = inquiries.filter(i => i.status === 'Pending').length;
    const preparedCount = inquiries.filter(i => i.status === 'Stock Prepared').length;

    res.json({
      success: true,
      count:   inquiries.length,
      metrics: {
        pendingCount,
        preparedCount,
        completedCount: inquiries.filter(i => i.status === 'Completed').length
      },
      data: inquiries
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// ==========================================
// POST /  —  REGISTER NEW APPOINTMENT
// ==========================================

/**
 * Creates a new inquiry document from customer-submitted form data.
 *
 * `status` is explicitly hardcoded to 'Pending' here rather than
 * relying on the schema default alone, preventing a client from
 * supplying a different status value in the request body and
 * bypassing the intended lifecycle entry point.
 */
router.post('/', async (req, res) => {
  try {
    const { customerName, phone, interestCategory, budgetRange, visitTime, notes, assignedPartner } = req.body;

    const newInquiry = new Inquiry({
      customerName,
      phone,
      interestCategory,
      budgetRange:     budgetRange || '₹ 1,00,000 - ₹ 3,00,000',
      visitTime,
      notes:           notes || '',
      status:          'Pending',
      assignedPartner: assignedPartner || 'General Floor'
    });

    const saved = await newInquiry.save();

    let whatsappNotification = { status: 'failed' };
    try {
      whatsappNotification = await sendRsvpWhatsAppNotification({
        requestId: saved._id ? String(saved._id) : undefined,
        customerName: saved.customerName,
        phone: saved.phone,
        interestCategory: saved.interestCategory,
        visitTime: saved.visitTime,
        notes: saved.notes
      });
    } catch (notifyErr) {
      console.warn('[WhatsApp RSVP] Secondary notification error:', notifyErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'VIP appointment scheduled successfully',
      data:    saved,
      whatsappNotification
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// ==========================================
// PATCH /:id/status  —  ADVANCE LIFECYCLE STATE
// ==========================================

/**
 * Updates the status field of an existing inquiry after validating
 * the incoming value against the allowed set. This gate prevents
 * arbitrary string values from entering the database and ensures
 * the status column always holds a recognised lifecycle state.
 *
 * Note: directional ordering (e.g., preventing regression from
 * 'Completed' back to 'Pending') is not enforced here; a transition
 * rules map can be introduced as a future enhancement if the workflow
 * requires strict one-way progression.
 */
router.patch('/:id/status', async (req, res) => {
  try {
    const { status }       = req.body;
    const validStatuses    = ['Pending', 'Stock Prepared', 'Completed'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const inquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    );

    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }

    res.json({
      success: true,
      message: `Inquiry status changed to ${status}`,
      data:    inquiry
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

// ==========================================
// DELETE /:id  —  REMOVE INQUIRY RECORD
// ==========================================

router.delete('/:id', async (req, res) => {
  try {
    const inquiry = await Inquiry.findByIdAndDelete(req.params.id);
    if (!inquiry) {
      return res.status(404).json({ success: false, message: 'Inquiry not found' });
    }
    res.json({ success: true, message: 'Inquiry deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
