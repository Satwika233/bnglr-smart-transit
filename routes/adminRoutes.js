const express = require('express');
const Bus = require('../models/bus');
const Route = require('../models/route');
const User = require('../models/user');
const Booking = require('../models/booking');
const Notification = require('../models/notification');
const EmergencyAlert = require('../models/Emergencyalert');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Admin Dashboard Overview Stats & Charts Data
router.get('/stats', protect, adminOnly, async (req, res) => {
    try {
        const totalBuses = await Bus.countDocuments();
        const activeBuses = await Bus.countDocuments({ status: 'ACTIVE' });
        const totalRoutes = await Route.countDocuments();
        const totalUsers = await User.countDocuments({ role: 'passenger' });
        const totalBookings = await Booking.countDocuments({ paymentStatus: 'PAID' });
        const bookings = await Booking.find({ paymentStatus: 'PAID' }).select('amountINR');
        const totalRevenue = bookings.reduce((sum, booking) => sum + (Number(booking.amountINR) || 0), 0);

        const buses = await Bus.find({}).populate('routeId');
        const alerts = await EmergencyAlert.find({}).sort({ createdAt: -1 }).limit(10);

        res.json({
            summary: { totalBuses, activeBuses, totalRoutes, totalUsers, totalBookings, totalRevenue },
            buses,
            alerts
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add New Bus
router.post('/buses', protect, adminOnly, async (req, res) => {
    try {
        const { busNumber, vehicleType, routeId, driverName, driverPhone, capacity, wheelchairAccessible } = req.body;
        if (!busNumber || !routeId) return res.status(400).json({ error: 'Bus number and route are required' });
        const route = await Route.findById(routeId);
        if (!route) return res.status(404).json({ error: 'Route not found' });

        const firstStop = route.stops && route.stops[0];
        const bus = await Bus.create({
            busNumber,
            vehicleType: vehicleType || 'BMTC Vajra AC',
            routeId,
            driverName: driverName || 'Ramesh Kumar',
            driverPhone: driverPhone || '+91 98450 11223',
            capacity: Number(capacity) || 45,
            wheelchairAccessible: Boolean(wheelchairAccessible),
            lat: firstStop ? firstStop.lat : 12.9716,
            lng: firstStop ? firstStop.lng : 77.5946,
            currentLocationText: firstStop ? `At Stop: ${firstStop.name}` : 'At Terminal'
        });
        res.status(201).json(bus);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Update Bus (Status, Driver, Route, Capacity)
router.put('/buses/:id', protect, adminOnly, async (req, res) => {
    try {
        if (req.body.routeId) {
            const route = await Route.findById(req.body.routeId);
            if (!route) return res.status(404).json({ error: 'Route not found' });
        }
        if (req.body.capacity !== undefined) {
            req.body.capacity = Number(req.body.capacity);
        }
        const bus = await Bus.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });
        if (!bus) return res.status(404).json({ error: 'Bus not found' });
        res.json(bus);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Delete Bus
router.delete('/buses/:id', protect, adminOnly, async (req, res) => {
    try {
        const bus = await Bus.findByIdAndDelete(req.params.id);
        if (!bus) return res.status(404).json({ error: 'Bus not found' });
        res.json({ message: 'Bus removed from fleet' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add New Route
router.post('/routes', protect, adminOnly, async (req, res) => {
    try {
        const route = await Route.create(req.body);
        res.status(201).json(route);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Update Route Status / Schedule / Broadcast Alert Notification
router.put('/routes/:id', protect, adminOnly, async (req, res) => {
    try {
        const route = await Route.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });
        if (!route) return res.status(404).json({ error: 'Route not found' });
        if (req.body.serviceStatus && req.body.serviceStatus !== 'ON_TIME') {
            await Notification.create({
                category: req.body.serviceStatus === 'DELAYED' ? 'DELAY' : 'ROUTE_CHANGE',
                title: `Service Alert: Route ${route.routeNumber} (${req.body.serviceStatus})`,
                message: req.body.alertMessage || `Route ${route.routeNumber} (${route.source} - ${route.destination}) is currently ${req.body.serviceStatus}.`
            });
        }
        res.json(route);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Manage Users & Bookings
router.get('/users-bookings', protect, adminOnly, async (req, res) => {
    try {
        const users = await User.find({}).select('-password').sort({ createdAt: -1 });
        const bookings = await Booking.find({})
            .populate('user', 'name email')
            .sort({ createdAt: -1 });
        res.json({ users, bookings });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;