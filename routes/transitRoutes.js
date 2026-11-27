const express = require('express');
const Route = require('../models/route');
const Bus = require('../models/bus');
const Notification = require('../models/notification');
const { predictCrowdLevel } = require('../services/telemetrySimulator');

const router = express.Router();

function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Search Routes by Source, Destination, Route Number, or Stop
router.get('/routes', async (req, res) => {
    try {
        const q = (req.query.q || '').toLowerCase().trim();
        const routes = await Route.find({});
        const buses = await Bus.find({});

        const filtered = routes.filter(r => {
            if (!q) return true;
            return r.routeNumber.toLowerCase().includes(q) ||
                   r.source.toLowerCase().includes(q) ||
                   r.destination.toLowerCase().includes(q) ||
                   r.stops.some(s => s.name.toLowerCase().includes(q));
        }).map(r => {
            const routeBuses = buses.filter(b => b.routeId.toString() === r._id.toString()).map(b => ({
                ...b.toObject(),
                crowdPrediction: predictCrowdLevel(b)
            }));
            const estTravelMins = Math.round(r.baseEstimatedMins * r.trafficMultiplier);
            return {
                ...r.toObject(),
                estimatedTravelMins: estTravelMins,
                availableBuses: routeBuses
            };
        });

        res.json(filtered);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Live Buses + Crowd Prediction + Stop ETA
router.get('/buses/live', async (req, res) => {
    try {
        const buses = await Bus.find({}).populate('routeId');
        const enriched = buses.map(b => {
            const route = b.routeId;
            const hasStops = route && route.stops && route.stops.length > 0;
            const nextStop = hasStops ? route.stops[(b.currentStopIndex + 1) % route.stops.length] : null;
            const etaNextStopMins = Math.max(1, Math.round((1 - b.progressToNextStop) * 5 * (route ? route.trafficMultiplier : 1)));
            return {
                ...b.toObject(),
                routeNumber: route ? route.routeNumber : 'N/A',
                mode: route ? route.mode : 'BMTC',
                serviceStatus: route ? route.serviceStatus : 'ON_TIME',
                nextStopName: nextStop ? nextStop.name : 'Terminal',
                etaNextStopMins,
                crowdPrediction: predictCrowdLevel(b)
            };
        });
        res.json(enriched);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Nearby Buses & Bus Stops from Passenger GPS Coordinates
router.get('/nearby', async (req, res) => {
    try {
        const lat = parseFloat(req.query.lat) || 12.9177;
        const lng = parseFloat(req.query.lng) || 77.6238;
        const radiusKm = parseFloat(req.query.radius) || 6;

        const buses = await Bus.find({}).populate('routeId');
        const routes = await Route.find({});

        const nearbyBuses = buses.map(b => {
            const dist = haversineKm(lat, lng, b.lat, b.lng);
            return {
                ...b.toObject(),
                routeNumber: b.routeId ? b.routeId.routeNumber : 'N/A',
                distanceKm: +dist.toFixed(2),
                etaMins: Math.max(1, Math.round((dist / 22) * 60)),
                crowdPrediction: predictCrowdLevel(b)
            };
        }).filter(b => b.distanceKm <= radiusKm).sort((a, b) => a.distanceKm - b.distanceKm);

        const stopMap = new Map();
        routes.forEach(r => {
            r.stops.forEach(s => {
                const dist = haversineKm(lat, lng, s.lat, s.lng);
                if (dist <= radiusKm) {
                    if (!stopMap.has(s.name)) {
                        stopMap.set(s.name, {
                            name: s.name,
                            lat: s.lat,
                            lng: s.lng,
                            wheelchairAccessible: s.wheelchairAccessible,
                            distanceKm: +dist.toFixed(2),
                            walkMins: Math.max(1, Math.round((dist / 4.8) * 60)),
                            routes: []
                        });
                    }
                    stopMap.get(s.name).routes.push(r.routeNumber);
                }
            });
        });

        res.json({
            userLocation: { lat, lng },
            nearbyBuses,
            nearbyStops: Array.from(stopMap.values()).sort((a, b) => a.distanceKm - b.distanceKm)
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// AI-Based Route Optimization Engine
router.get('/optimize', async (req, res) => {
    try {
        const { from, to, preference = 'fastest', wheelchair = 'false' } = req.query;
        if (!from || !to || from === to) {
            return res.status(400).json({ error: 'Please select distinct source and destination stops.' });
        }

        const requireWheelchair = wheelchair === 'true';
        const routes = await Route.find({ serviceStatus: { $ne: 'CANCELLED' } });
        const buses = await Bus.find({});
        const recommendations = [];

        // 1. Direct Routes
        for (const r of routes) {
            const idxFrom = r.stops.findIndex(s => s.name === from);
            const idxTo = r.stops.findIndex(s => s.name === to);
            if (idxFrom !== -1 && idxTo !== -1 && idxFrom !== idxTo) {
                const startIdx = Math.min(idxFrom, idxTo);
                const endIdx = Math.max(idxFrom, idxTo);
                const segmentStops = r.stops.slice(startIdx, endIdx + 1);
                const segmentDist = Math.abs(r.stops[idxTo].kmFromStart - r.stops[idxFrom].kmFromStart) || 3;
                const estTime = Math.max(5, Math.round((segmentDist / (r.mode === 'METRO' ? 35 : 22)) * 60 * r.trafficMultiplier));

                const matchingBuses = buses.filter(b => b.routeId.toString() === r._id.toString() && (!requireWheelchair || b.wheelchairAccessible));
                if (requireWheelchair && matchingBuses.length === 0) continue;

                const bestBus = matchingBuses.sort((a, b) => (a.currentOccupancy / a.capacity) - (b.currentOccupancy / b.capacity))[0];
                const crowd = bestBus ? predictCrowdLevel(bestBus) : { level: 'Moderate', occupancyPct: 50 };

                // AI Multi-Factor Score (lower is better)
                let aiScore = estTime;
                if (preference === 'shortest') aiScore = segmentDist * 3;
                if (preference === 'less_crowded') aiScore = estTime + crowd.occupancyPct * 0.5;
                if (r.serviceStatus === 'DELAYED') aiScore += 20;

                recommendations.push({
                    type: 'DIRECT',
                    transfers: 0,
                    totalDistanceKm: +segmentDist.toFixed(1),
                    totalTimeMins: estTime,
                    trafficStatus: r.trafficMultiplier > 1.3 ? 'Heavy Traffic' : 'Smooth Flow',
                    serviceStatus: r.serviceStatus,
                    recommendedBus: bestBus ? bestBus.busNumber : 'Scheduled Service',
                    wheelchairAccessible: bestBus ? bestBus.wheelchairAccessible : true,
                    crowdLevel: crowd.level,
                    occupancyPct: crowd.occupancyPct,
                    aiScore: +aiScore.toFixed(1),
                    legs: [{
                        routeId: r._id,
                        routeNumber: r.routeNumber,
                        mode: r.mode,
                        from,
                        to,
                        stopsCount: segmentStops.length - 1,
                        estTimeMins: estTime
                    }]
                });
            }
        }

        // 2. Multi-Route / 1-Transfer Alternatives (Handles delays or indirect corridors)
        for (const r1 of routes) {
            const idxFrom = r1.stops.findIndex(s => s.name === from);
            if (idxFrom === -1) continue;

            for (const r2 of routes) {
                if (r1._id.toString() === r2._id.toString()) continue;
                const idxTo = r2.stops.findIndex(s => s.name === to);
                if (idxTo === -1) continue;

                const interchange = r1.stops.find(s1 => s1.name !== from && s1.name !== to && r2.stops.some(s2 => s2.name === s1.name));
                if (!interchange) continue;

                const idxInter1 = r1.stops.findIndex(s => s.name === interchange.name);
                const idxInter2 = r2.stops.findIndex(s => s.name === interchange.name);

                const dist1 = Math.abs(r1.stops[idxInter1].kmFromStart - r1.stops[idxFrom].kmFromStart) || 2.5;
                const dist2 = Math.abs(r2.stops[idxTo].kmFromStart - r2.stops[idxInter2].kmFromStart) || 2.5;
                const totalDist = +(dist1 + dist2).toFixed(1);

                const time1 = Math.max(4, Math.round((dist1 / (r1.mode === 'METRO' ? 35 : 22)) * 60 * r1.trafficMultiplier));
                const time2 = Math.max(4, Math.round((dist2 / (r2.mode === 'METRO' ? 35 : 22)) * 60 * r2.trafficMultiplier));
                const totalTime = time1 + time2 + 6; // 6 min transfer buffer

                let aiScore = totalTime + 8; // slight transfer penalty
                if (preference === 'shortest') aiScore = totalDist * 3 + 5;
                if (preference === 'min_transfers') aiScore += 25;

                recommendations.push({
                    type: '1-TRANSFER ALTERNATIVE',
                    transfers: 1,
                    interchangeStop: interchange.name,
                    totalDistanceKm: totalDist,
                    totalTimeMins: totalTime,
                    trafficStatus: (r1.trafficMultiplier > 1.3 || r2.trafficMultiplier > 1.3) ? 'Moderate/Heavy' : 'Optimal',
                    serviceStatus: 'ON_TIME',
                    recommendedBus: `${r1.routeNumber} → ${r2.routeNumber}`,
                    wheelchairAccessible: true,
                    crowdLevel: 'Low-Moderate',
                    occupancyPct: 42,
                    aiScore: +aiScore.toFixed(1),
                    legs: [
                        { routeId: r1._id, routeNumber: r1.routeNumber, mode: r1.mode, from, to: interchange.name, estTimeMins: time1 },
                        { routeId: r2._id, routeNumber: r2.routeNumber, mode: r2.mode, from: interchange.name, to, estTimeMins: time2 }
                    ]
                });
            }
        }

        recommendations.sort((a, b) => a.aiScore - b.aiScore);
        res.json({ from, to, preference, recommendations: recommendations.slice(0, 5) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get Passenger Notifications
router.get('/notifications', async (req, res) => {
    try {
        const notes = await Notification.find({}).sort({ createdAt: -1 }).limit(15);
        res.json(notes);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;