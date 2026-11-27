const mongoose = require('mongoose');
const Bus = require('../models/bus');
const Route = require('../models/route');

// Predicts crowd level combining real-time occupancy + historical Bengaluru peak-hour load
function predictCrowdLevel(bus) {
    const hour = new Date().getHours();
    const isPeakHour = (hour >= 8 && hour <= 11) || (hour >= 17 && hour <= 21);
    const liveRatio = bus.currentOccupancy / bus.capacity;
    const historicalFactor = isPeakHour ? 0.12 : -0.05;
    const predictedRatio = Math.min(1, Math.max(0.05, liveRatio + historicalFactor));

    let level = 'Low';
    if (predictedRatio >= 0.75) level = 'High';
    else if (predictedRatio >= 0.45) level = 'Moderate';

    return {
        level,
        occupancyPct: Math.round(predictedRatio * 100),
        availableSeats: Math.max(0, bus.capacity - bus.currentOccupancy),
        isPeakHour,
        predictionSource: 'Simulated Historical + Live Load Model'
    };
}

// Updates GPS coordinates of all active Bengaluru buses & Metro trains every 3 seconds
function startTelemetryEngine() {
    setInterval(async () => {
        if (mongoose.connection.readyState !== 1) return;
        try {
            const buses = await Bus.find({ status: { $ne: 'MAINTENANCE' } });
            const routes = await Route.find({});
            const routeMap = new Map(routes.map(r => [r._id.toString(), r]));
            const ops = [];

            for (const bus of buses) {
                if (!bus.routeId) continue;
                const route = routeMap.get(bus.routeId.toString());
                if (!route || !route.stops || route.stops.length < 2) continue;

                const currentStop = route.stops[bus.currentStopIndex] || route.stops[0];
                const nextStopIndex = (bus.currentStopIndex + 1) % route.stops.length;
                const nextStop = route.stops[nextStopIndex];

                let progress = bus.progressToNextStop + 0.25;
                let stopIndex = bus.currentStopIndex;
                let lat = bus.lat;
                let lng = bus.lng;
                let currentLocationText = bus.currentLocationText;
                let currentOccupancy = bus.currentOccupancy;

                if (progress >= 1) {
                    stopIndex = nextStopIndex;
                    progress = 0;
                    lat = nextStop.lat;
                    lng = nextStop.lng;
                    currentLocationText = `At Stop: ${nextStop.name}`;

                    const delta = Math.floor(Math.random() * 11) - 5;
                    currentOccupancy = Math.max(4, Math.min(bus.capacity, currentOccupancy + delta));
                } else {
                    lat = +(currentStop.lat + (nextStop.lat - currentStop.lat) * progress).toFixed(5);
                    lng = +(currentStop.lng + (nextStop.lng - currentStop.lng) * progress).toFixed(5);
                    currentLocationText = `In Transit: ${currentStop.name} → ${nextStop.name}`;
                }

                ops.push({
                    updateOne: {
                        filter: { _id: bus._id },
                        update: {
                            $set: {
                                currentStopIndex: stopIndex,
                                progressToNextStop: progress,
                                lat,
                                lng,
                                currentLocationText,
                                currentOccupancy
                            }
                        }
                    }
                });
            }

            if (ops.length > 0) {
                await Bus.bulkWrite(ops);
            }
        } catch (err) {
            console.error('Telemetry tick error:', err.message);
        }
    }, 3000);
}

module.exports = { startTelemetryEngine, predictCrowdLevel };
