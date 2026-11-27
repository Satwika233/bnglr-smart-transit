const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema({
    name: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    kmFromStart: { type: Number, required: true },
    wheelchairAccessible: { type: Boolean, default: true }
});

const routeSchema = new mongoose.Schema({
    routeNumber: { type: String, required: true, unique: true },
    mode: { type: String, enum: ['BMTC', 'METRO'], default: 'BMTC' },
    source: { type: String, required: true },
    destination: { type: String, required: true },
    distanceKm: { type: Number, required: true },
    baseEstimatedMins: { type: Number, required: true },
    trafficMultiplier: { type: Number, default: 1.15 }, // 1.0 = clear, 1.5 = heavy BLR traffic
    serviceStatus: { type: String, enum: ['ON_TIME', 'DELAYED', 'DIVERTED', 'CANCELLED'], default: 'ON_TIME' },
    alertMessage: { type: String, default: '' },
    schedule: {
        firstBus: { type: String, default: '05:30 AM' },
        lastBus: { type: String, default: '11:15 PM' },
        frequencyMins: { type: Number, default: 10 }
    },
    stops: [stopSchema]
}, { timestamps: true });

module.exports = mongoose.models.Route || mongoose.model('Route', routeSchema);