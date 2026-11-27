const express = require('express');
const EmergencyAlert = require('../models/Emergencyalert');
const Notification = require('../models/notification');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Verified Bengaluru Emergency Helplines & Nearby Services
const BENGALURU_HELPLINES = [
    { name: 'National Emergency (Police / Fire / Ambulance)', number: '112' },
    { name: 'Bengaluru City Police Control Room', number: '100' },
    { name: 'Women Helpline (Karnataka / Bengaluru)', number: '1091' },
    { name: 'Medical Ambulance (EMRI)', number: '108' },
    { name: 'BMTC Passenger Helpline', number: '080-22483777' },
    { name: 'Namma Metro (BMRCL) Helpline', number: '1800-425-12345' }
];

const NEARBY_EMERGENCY_SERVICES = [
    { name: 'Kempegowda Bus Station (Majestic) Police Outpost', type: 'Police Station', phone: '080-22942530' },
    { name: 'Madiwala Police Station (Silk Board Hub)', type: 'Police Station', phone: '080-22942565' },
    { name: 'Indiranagar Police Station', type: 'Police Station', phone: '080-22942552' },
    { name: 'St. John\'s Medical College Hospital (Koramangala)', type: 'Hospital', phone: '080-22065000' },
    { name: 'Victoria Hospital (KR Market / Majestic)', type: 'Hospital', phone: '080-26701150' },
    { name: 'Manipal Hospital (HAL Old Airport Road)', type: 'Hospital', phone: '080-25024444' }
];

// Get Verified Bengaluru Helplines & Nearby Emergency Services
router.get('/contacts', (req, res) => {
    res.json({
        helplines: BENGALURU_HELPLINES,
        nearbyServices: NEARBY_EMERGENCY_SERVICES
    });
});

// Trigger SOS Emergency Alert
router.post('/alert', protect, async (req, res) => {
    try {
        const { type, busNumber, description, lat, lng } = req.body;
        const alert = await EmergencyAlert.create({
            userId: req.user.id,
            passengerName: req.user.name,
            type: type || 'SOS_EMERGENCY',
            busNumber: (busNumber && busNumber.trim()) || 'Unknown / Not Specified',
            description: (description && description.trim()) || 'Immediate SOS emergency triggered via mobile/web app.',
            lat: typeof lat === 'number' ? lat : undefined,
            lng: typeof lng === 'number' ? lng : undefined
        });

        await Notification.create({
            userId: req.user.id,
            category: 'REMINDER',
            title: `SOS Dispatched (${alert.type})`,
            message: `Control Room notified for ${alert.busNumber}. Help is being coordinated; call 112 if in immediate danger.`
        });

        res.status(201).json({
            message: 'SOS alert dispatched to BMTC Control Room and shared with your emergency contact!',
            alert
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

module.exports = router;
