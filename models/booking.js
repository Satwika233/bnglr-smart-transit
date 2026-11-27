const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route' },
  busId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bus' },
  ticketType: { type: String, enum: ['SINGLE', 'RETURN', 'DAY_PASS'], default: 'SINGLE' },
  journeyDate: { type: String },
  transitType: { type: String, enum: ['BMTC', 'METRO'], required: true },
  routeOrLine: { type: String, required: true }, // e.g. "500-D" or "Purple Line"
  fromStop: { type: String, required: true },
  toStop: { type: String, required: true },
  passengers: { type: Number, default: 1, min: 1, max: 6 },
  amountINR: { type: Number, required: true },

  // Payment tracking
  razorpayOrderId: { type: String, required: true, unique: true },
  razorpayPaymentId: { type: String },
  paymentStatus: {
    type: String,
    enum: ['PENDING', 'PAID', 'FAILED'],
    default: 'PENDING'
  },

  // Ticket & QR validation
  ticketCode: { type: String, unique: true, sparse: true },
  qrToken: { type: String },
  qrDataUrl: { type: String },
  ticketStatus: {
    type: String,
    enum: ['UNISSUED', 'ACTIVE', 'USED', 'EXPIRED'],
    default: 'UNISSUED'
  },
  validUntil: { type: Date },
  usedAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);