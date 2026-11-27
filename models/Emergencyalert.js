const mongoose = require('mongoose');

const emergencyAlertSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    passengerName: { type: String, required: true },
    type: { type: String, enum: ['SOS_EMERGENCY', 'UNSAFE_SITUATION', 'MEDICAL'], default: 'SOS_EMERGENCY' },
    busNumber: { type: String, default: 'Unknown' },
    description: { type: String, required: true },
    lat: { type: Number },
    lng: { type: Number },
    resolved: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.models.EmergencyAlert || mongoose.model('EmergencyAlert', emergencyAlertSchema);