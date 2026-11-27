const mongoose = require('mongoose');

const busSchema = new mongoose.Schema({
    busNumber: { type: String, required: true, unique: true }, // e.g., KA-57-F-1842
    vehicleType: { type: String, default: 'BMTC Vajra AC' },
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Route', required: true },
    driverName: { type: String, default: 'Ramesh Kumar' },
    driverPhone: { type: String, default: '+91 98450 11223' },
    capacity: { type: Number, default: 45 },
    currentOccupancy: { type: Number, default: 18 },
    wheelchairAccessible: { type: Boolean, default: true },
    status: { type: String, enum: ['ACTIVE', 'DELAYED', 'MAINTENANCE'], default: 'ACTIVE' },
    telemetrySource: { type: String, default: 'SIMULATED_GPS' },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    currentStopIndex: { type: Number, default: 0 },
    progressToNextStop: { type: Number, default: 0 },
    currentLocationText: { type: String, default: 'At Terminal' },
    historicalLoadProfile: { type: [Number], default: [25, 45, 80, 90, 65, 50, 85, 70] }
}, { timestamps: true });

module.exports = mongoose.models.Bus || mongoose.model('Bus', busSchema);