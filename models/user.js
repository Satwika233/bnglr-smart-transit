const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['passenger', 'admin'], default: 'passenger' },
    phone: { type: String, default: '+91 98765 43210' },
    emergencyContact: {
        name: { type: String, default: 'Family Contact' },
        phone: { type: String, default: '112' }
    },
    accessibilityNeeds: {
        wheelchairRequired: { type: Boolean, default: false },
        highContrast: { type: Boolean, default: false },
        largeText: { type: Boolean, default: false }
    },
    favoriteRoutes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Route' }],
    favoriteStops: [{ type: String }]
}, { timestamps: true });

module.exports = mongoose.models.User || mongoose.model('User', userSchema);