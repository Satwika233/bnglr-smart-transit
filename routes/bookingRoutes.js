const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Razorpay = require('razorpay');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');
const Booking = require('../models/booking');
const Route = require('../models/route');
const Bus = require('../models/bus');
const { protect } = require('../middleware/auth');

const router = express.Router();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

function isRazorpayConfigured() {
  return Boolean(
    process.env.RAZORPAY_KEY_ID &&
    process.env.RAZORPAY_KEY_SECRET &&
    !process.env.RAZORPAY_KEY_ID.includes('your_') &&
    process.env.RAZORPAY_KEY_SECRET !== 'your_key_secret'
  );
}

// Server-side Bengaluru fare calculation (prevents client price tampering)
function calculateFareINR(transitType, passengers = 1, distanceKm = 8) {
  const count = Math.max(1, Math.min(6, Number(passengers) || 1));
  if (transitType === 'METRO') {
    // Namma Metro slab-style fare: ₹10 base up to ₹60 max
    const perHead = Math.min(60, Math.max(10, Math.ceil(distanceKm / 2) * 10));
    return perHead * count;
  }
  // BMTC stage fare: ₹10 base up to ₹45 max
  const perHead = Math.min(45, Math.max(10, Math.ceil(distanceKm / 3) * 5 + 10));
  return perHead * count;
}

// 0. Live Fare Preview for Booking UI
router.get('/fare-preview', async (req, res) => {
  try {
    const { routeId, busId, boardingStop, destinationStop, ticketType = 'SINGLE', passengers = 1 } = req.query;
    const pax = Math.max(1, Math.min(6, Number(passengers) || 1));

    if (!routeId) return res.status(400).json({ error: 'Route is required' });
    if (!mongoose.Types.ObjectId.isValid(routeId)) return res.status(400).json({ error: 'Invalid route ID' });
    if (busId && !mongoose.Types.ObjectId.isValid(busId)) return res.status(400).json({ error: 'Invalid bus ID' });

    const route = await Route.findById(routeId).lean();
    if (!route) return res.status(404).json({ error: 'Route not found' });

    const bus = busId ? await Bus.findById(busId).lean() : null;
    const stops = route.stops || [];
    const fromIdx = stops.findIndex(s => s.name === boardingStop);
    const toIdx = stops.findIndex(s => s.name === destinationStop);
    if (fromIdx === -1 || toIdx === -1) return res.status(400).json({ error: 'Boarding or destination stop is not on this route' });
    const stopsCount = Math.max(1, Math.abs(toIdx - fromIdx));

    const ratio = stops.length > 1 ? stopsCount / (stops.length - 1) : 0.5;
    const distanceKm = Math.max(1, Math.round((route.distanceKm || 10) * ratio * 10) / 10);

    let perPassengerFare = calculateFareINR(route.mode, 1, distanceKm);
    if (bus && /volvo|ac|vajra/i.test(bus.vehicleType || '')) {
      perPassengerFare = Math.min(95, perPassengerFare + 15);
    }
    if (ticketType === 'DAY_PASS') {
      perPassengerFare = route.mode === 'METRO' ? 200 : 80;
    } else if (ticketType === 'RETURN') {
      perPassengerFare = perPassengerFare * 2;
    }

    res.json({
      mode: route.mode,
      passengers: pax,
      stopsCount,
      perPassengerFare,
      totalFare: perPassengerFare * pax
    });
  } catch (err) {
    console.error('Fare Preview Error:', err);
    res.status(500).json({ error: 'Failed to calculate fare' });
  }
});

// 1. Create Razorpay Order (or Mock Order when Razorpay keys are not set)
router.post('/create-order', protect, async (req, res) => {
  try {
    const { transitType, routeOrLine, fromStop, toStop, passengers, routeId, busId, ticketType = 'SINGLE', journeyDate } = req.body;

    if (!transitType || !routeOrLine || !fromStop || !toStop || !routeId) {
      return res.status(400).json({ error: 'Missing route or station details' });
    }
    if (!mongoose.Types.ObjectId.isValid(routeId) || (busId && !mongoose.Types.ObjectId.isValid(busId))) {
      return res.status(400).json({ error: 'Invalid route or bus ID' });
    }

    const route = await Route.findById(routeId).lean();
    if (!route) return res.status(404).json({ error: 'Route not found' });
    if (route.mode !== transitType) return res.status(400).json({ error: 'Transit type does not match the route' });

    const stops = route.stops || [];
    const fromIdx = stops.findIndex(s => s.name === fromStop);
    const toIdx = stops.findIndex(s => s.name === toStop);
    if (fromIdx === -1 || toIdx === -1) return res.status(400).json({ error: 'Boarding or destination stop is not on this route' });
    if (ticketType !== 'DAY_PASS' && fromIdx === toIdx) return res.status(400).json({ error: 'Please select different origin and destination stops' });

    const stopsCount = Math.max(1, Math.abs(toIdx - fromIdx));
    const ratio = stops.length > 1 ? stopsCount / (stops.length - 1) : 0.5;
    const distanceKm = Math.max(1, Math.round((route.distanceKm || 10) * ratio * 10) / 10);
    const pax = Math.max(1, Math.min(6, Number(passengers) || 1));

    let perPassengerFare = calculateFareINR(transitType, 1, distanceKm);
    if (busId) {
      const bus = await Bus.findById(busId).lean();
      if (!bus || bus.routeId.toString() !== routeId) return res.status(400).json({ error: 'Selected vehicle is not on this route' });
      if (/volvo|ac|vajra/i.test(bus.vehicleType || '')) perPassengerFare = Math.min(95, perPassengerFare + 15);
    }
    if (ticketType === 'DAY_PASS') perPassengerFare = transitType === 'METRO' ? 200 : 80;
    if (ticketType === 'RETURN') perPassengerFare *= 2;
    const amountINR = perPassengerFare * pax;

    const receipt = `namma_${Date.now()}`;

    if (!isRazorpayConfigured()) {
      const mockOrderId = `order_mock_${Date.now()}`;
      const booking = await Booking.create({
        user: req.user.id,
        routeId,
        busId: busId || undefined,
        ticketType,
        journeyDate,
        transitType,
        routeOrLine,
        fromStop,
        toStop,
        passengers: pax,
        amountINR,
        razorpayOrderId: mockOrderId,
        paymentStatus: 'PENDING'
      });

      return res.json({
        mockPayment: true,
        bookingId: booking._id,
        orderId: mockOrderId,
        amount: amountINR * 100,
        currency: 'INR'
      });
    }

    const order = await razorpay.orders.create({
      amount: amountINR * 100, // Razorpay requires amount in paise
      currency: 'INR',
      receipt
    });

    const booking = await Booking.create({
      user: req.user.id,
      routeId,
      busId: busId || undefined,
      ticketType,
      journeyDate,
      transitType,
      routeOrLine,
      fromStop,
      toStop,
      passengers: pax,
      amountINR,
      razorpayOrderId: order.id,
      paymentStatus: 'PENDING'
    });

    res.json({
      mockPayment: false,
      bookingId: booking._id,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID
    });
  } catch (err) {
    console.error('Create Order Error:', err);
    res.status(500).json({ error: 'Failed to create payment order' });
  }
});

// 2. Verify Razorpay Payment (or Mock Payment) & Issue Signed QR Ticket
router.post('/verify-payment', protect, async (req, res) => {
  try {
    const { bookingId, razorpay_payment_id, razorpay_signature } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }
    if (booking.user && booking.user.toString() !== req.user.id) {
      return res.status(403).json({ error: 'You cannot verify this booking' });
    }
    if (booking.paymentStatus === 'PAID') {
      return res.status(409).json({ error: 'Payment has already been verified' });
    }

    const isMockOrder = typeof booking.razorpayOrderId === 'string' && booking.razorpayOrderId.startsWith('order_mock_');

    if (!isMockOrder) {
      const body = `${booking.razorpayOrderId}|${razorpay_payment_id}`;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body)
        .digest('hex');

      const providedSignature = typeof razorpay_signature === 'string' ? razorpay_signature : '';
      const signatureMatches =
        providedSignature.length === expectedSignature.length &&
        crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(providedSignature));

      if (!signatureMatches) {
        booking.paymentStatus = 'FAILED';
        await booking.save();
        return res.status(400).json({ error: 'Invalid payment signature' });
      }
    }

    const paymentId = razorpay_payment_id || (isMockOrder ? `pay_mock_${Date.now()}` : '');
    const ticketCode = `BLR-${booking.transitType}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const validUntil = new Date(Date.now() + 2 * 60 * 60 * 1000);

    const qrToken = jwt.sign(
      {
        bookingId: booking._id.toString(),
        ticketCode,
        transitType: booking.transitType,
        routeOrLine: booking.routeOrLine,
        fromStop: booking.fromStop,
        toStop: booking.toStop,
        passengers: booking.passengers
      },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );

    const qrDataUrl = await QRCode.toDataURL(qrToken, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 260
    });

    booking.razorpayPaymentId = paymentId;
    booking.paymentStatus = 'PAID';
    booking.ticketCode = ticketCode;
    booking.qrToken = qrToken;
    booking.qrDataUrl = qrDataUrl;
    booking.ticketStatus = 'ACTIVE';
    booking.validUntil = validUntil;
    await booking.save();

    res.json({
      success: true,
      mockPayment: isMockOrder,
      ticket: {
        ticketCode: booking.ticketCode,
        transitType: booking.transitType,
        routeOrLine: booking.routeOrLine,
        fromStop: booking.fromStop,
        toStop: booking.toStop,
        passengers: booking.passengers,
        amountINR: booking.amountINR,
        validUntil: booking.validUntil,
        qrDataUrl: booking.qrDataUrl
      }
    });
  } catch (err) {
    console.error('Verify Payment Error:', err);
    res.status(500).json({ error: 'Payment verification failed' });
  }
});

// Passenger ticket history
router.get('/my', protect, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user.id })
      .populate('routeId', 'routeNumber mode')
      .populate('busId', 'busNumber')
      .sort({ createdAt: -1 });

    res.json(bookings.map(booking => ({
      _id: booking._id,
      mode: booking.routeId?.mode || booking.transitType,
      routeId: booking.routeId,
      busId: booking.busId,
      ticketCode: booking.ticketCode,
      fare: booking.amountINR,
      passengers: booking.passengers,
      ticketType: booking.ticketType,
      boardingStop: booking.fromStop,
      destinationStop: booking.toStop,
      journeyDate: booking.journeyDate || booking.createdAt.toISOString().slice(0, 10),
      status: booking.ticketStatus === 'ACTIVE' && booking.paymentStatus === 'PAID'
        ? 'CONFIRMED'
        : booking.ticketStatus === 'USED'
          ? 'USED'
          : booking.paymentStatus === 'FAILED'
            ? 'FAILED'
            : 'CANCELLED',
      qrData: booking.qrToken || booking.qrDataUrl
    })));
  } catch (err) {
    console.error('Ticket History Error:', err);
    res.status(500).json({ error: 'Failed to load ticket history' });
  }
});

// Cancel a confirmed ticket
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (!booking.user || booking.user.toString() !== req.user.id) {
      return res.status(403).json({ error: 'You cannot cancel this booking' });
    }
    if (booking.ticketStatus === 'USED') {
      return res.status(409).json({ error: 'A used ticket cannot be cancelled' });
    }
    booking.ticketStatus = 'EXPIRED';
    booking.validUntil = new Date();
    await booking.save();
    res.json({ message: 'Ticket cancelled successfully' });
  } catch (err) {
    console.error('Ticket Cancel Error:', err);
    res.status(500).json({ error: 'Failed to cancel ticket' });
  }
});

// 3. Conductor / Metro Gate Ticket Validation (Single-Use)
router.post('/validate-ticket', async (req, res) => {
  try {
    const { qrToken } = req.body;
    if (!qrToken) {
      return res.status(400).json({ valid: false, message: 'No QR token provided' });
    }

    const decoded = jwt.verify(qrToken, process.env.JWT_SECRET);
    const booking = await Booking.findById(decoded.bookingId);

    if (!booking || booking.paymentStatus !== 'PAID') {
      return res.status(404).json({ valid: false, message: 'Unpaid or invalid ticket' });
    }
    if (booking.ticketStatus === 'USED') {
      const usedTime = booking.usedAt
        ? booking.usedAt.toLocaleTimeString()
        : 'an earlier time';
      return res.status(409).json({
        valid: false,
        message: `Ticket ${booking.ticketCode} already used at ${usedTime}`
      });
    }
    if (new Date() > booking.validUntil) {
      booking.ticketStatus = 'EXPIRED';
      await booking.save();
      return res.status(410).json({ valid: false, message: 'Ticket expired' });
    }

    booking.ticketStatus = 'USED';
    booking.usedAt = new Date();
    await booking.save();

    res.json({
      valid: true,
      message: `Entry Approved — ${booking.ticketCode} (${booking.passengers} pax)`,
      ticket: {
        ticketCode: booking.ticketCode,
        routeOrLine: booking.routeOrLine,
        fromStop: booking.fromStop,
        toStop: booking.toStop,
        passengers: booking.passengers
      }
    });
  } catch (err) {
    res.status(400).json({ valid: false, message: 'Forged or expired QR code' });
  }
});

module.exports = router;