const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/user');
const Route = require('../models/route');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Register Passenger
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, phone } = req.body || {};
        if (typeof name !== 'string' || !name.trim() ||
            typeof email !== 'string' || !email.trim() ||
            typeof password !== 'string' || !password) {
            return res.status(400).json({ error: 'Name, email, and password are required' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existing = await User.findOne({ email: normalizedEmail });
        if (existing) return res.status(409).json({ error: 'Email already registered' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            phone: typeof phone === 'string' ? phone.trim() : undefined
        });
        res.status(201).json({ message: 'Registration successful! Please log in.', userId: user._id });
    } catch (err) {
        if (err.code === 11000) return res.status(409).json({ error: 'Email already registered' });
        res.status(500).json({ error: err.message });
    }
});

// Login (Passenger or Admin)
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body || {};
        if (typeof email !== 'string' || !email.trim() ||
            typeof password !== 'string' || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }
        const user = await User.findOne({ email: email.trim().toLowerCase() }).populate('favoriteRoutes');
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        const token = jwt.sign(
            { id: user._id, name: user.name, email: user.email, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '12h' }
        );

        res.json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                emergencyContact: user.emergencyContact,
                accessibilityNeeds: user.accessibilityNeeds,
                favoriteRoutes: user.favoriteRoutes,
                favoriteStops: user.favoriteStops
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get Profile
router.get('/profile', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password').populate('favoriteRoutes');
        if (!user) return res.status(404).json({ error: 'User not found' });
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update Profile, Emergency Contact & Accessibility Preferences
router.put('/profile', protect, async (req, res) => {
    try {
        const { name, phone, emergencyContact, accessibilityNeeds } = req.body || {};
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        if (name !== undefined) {
            if (typeof name !== 'string' || !name.trim()) {
                return res.status(400).json({ error: 'Name must be a non-empty string' });
            }
            user.name = name.trim();
        }
        if (phone !== undefined) {
            if (typeof phone !== 'string') return res.status(400).json({ error: 'Phone must be a string' });
            user.phone = phone.trim();
        }
        if (emergencyContact !== undefined) {
            if (!emergencyContact || typeof emergencyContact !== 'object' || Array.isArray(emergencyContact)) {
                return res.status(400).json({ error: 'Emergency contact must be an object' });
            }
            for (const field of ['name', 'phone']) {
                if (emergencyContact[field] !== undefined) {
                    if (typeof emergencyContact[field] !== 'string') {
                        return res.status(400).json({ error: `Emergency contact ${field} must be a string` });
                    }
                    user.set(`emergencyContact.${field}`, emergencyContact[field].trim());
                }
            }
        }
        if (accessibilityNeeds !== undefined) {
            const allowedNeeds = ['wheelchairRequired', 'highContrast', 'largeText'];
            if (!accessibilityNeeds || typeof accessibilityNeeds !== 'object' || Array.isArray(accessibilityNeeds)) {
                return res.status(400).json({ error: 'Accessibility needs must be an object' });
            }
            for (const [field, value] of Object.entries(accessibilityNeeds)) {
                if (!allowedNeeds.includes(field) || typeof value !== 'boolean') {
                    return res.status(400).json({ error: `Invalid accessibility preference: ${field}` });
                }
                user.set(`accessibilityNeeds.${field}`, value);
            }
        }
        await user.save();
        const updated = await User.findById(req.user.id).select('-password').populate('favoriteRoutes');
        res.json({ message: 'Profile updated successfully', user: updated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Toggle Favourite Route
router.post('/favorites/route/:routeId', protect, async (req, res) => {
    try {
        const { routeId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(routeId)) {
            return res.status(400).json({ error: 'Invalid route ID' });
        }
        const route = await Route.findById(routeId);
        if (!route) return res.status(404).json({ error: 'Route not found' });
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        const normalizedRouteId = routeId.toLowerCase();
        const idx = user.favoriteRoutes.findIndex(id => id.toString() === normalizedRouteId);
        if (idx === -1) user.favoriteRoutes.push(route._id);
        else user.favoriteRoutes.splice(idx, 1);
        await user.save();
        const updated = await User.findById(req.user.id).populate('favoriteRoutes');
        res.json({ favoriteRoutes: updated.favoriteRoutes });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Toggle Favourite Stop
router.post('/favorites/stop', protect, async (req, res) => {
    try {
        const { stopName } = req.body || {};
        if (typeof stopName !== 'string' || !stopName.trim()) {
            return res.status(400).json({ error: 'Stop name is required' });
        }
        const normalizedStopName = stopName.trim();
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ error: 'User not found' });
        const idx = user.favoriteStops.indexOf(normalizedStopName);
        if (idx === -1) user.favoriteStops.push(normalizedStopName);
        else user.favoriteStops.splice(idx, 1);
        await user.save();
        res.json({ favoriteStops: user.favoriteStops });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;