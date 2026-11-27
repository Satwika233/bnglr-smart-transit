const API = '/api';
let token = localStorage.getItem('transit_token') || '';
let currentUser = null;
try {
    currentUser = JSON.parse(localStorage.getItem('transit_user') || 'null');
} catch {
    localStorage.removeItem('transit_user');
}
let allRoutes = [];
let masterRoutes = [];
let allBuses = [];
let currentBookingMode = 'ALL';
let userLat = 12.9177;
let userLng = 77.6238;
let occupancyChartInstance = null;

// Initialize Leaflet Map (safe even if external CDN fails/lags)
let map = null;
const busMarkers = {};
let userMarker = null;

if (typeof L !== 'undefined') {
    map = L.map('map').setView([userLat, userLng], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    userMarker = L.circleMarker([userLat, userLng], {
        radius: 10, fillColor: '#2563eb', color: '#fff', weight: 3, fillOpacity: 1
    }).addTo(map).bindPopup('<b>Your Location (Central Silk Board)</b>');
} else {
    const mapEl = document.getElementById('map');
    if (mapEl) {
        mapEl.innerHTML = '<div style="padding:1.5rem; text-align:center; color:#64748b;">Map tiles unavailable (Leaflet CDN blocked/offline). Live bus list and all other tabs still work normally.</div>';
    }
}

// ==========================================
// NAVIGATION & ACCESSIBILITY FEATURES
// ==========================================
document.getElementById('menuToggleBtn').addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar');
    if (window.innerWidth <= 960) {
        sidebar.classList.toggle('open');
    } else {
        sidebar.classList.toggle('collapsed');
        if (map) setTimeout(() => map.invalidateSize(), 260);
    }
});

document.querySelector('.main-content')?.addEventListener('click', () => {
    if (window.innerWidth <= 960) {
        document.getElementById('sidebar').classList.remove('open');
    }
});

function switchTab(tabName) {
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    const panel = document.getElementById(`tab-${tabName}`);
    if (panel) panel.classList.add('active');

    const navBtn = document.querySelector(`.nav-item[data-tab="${tabName}"]`);
    if (navBtn) navBtn.classList.add('active');

    document.getElementById('sidebar').classList.remove('open');

    if (tabName === 'live-map' && map) setTimeout(() => map.invalidateSize(), 150);
    if (tabName === 'dashboard') {
        if (token) loadPassengerDashboard();
        else {
            document.getElementById('bookingHistoryContainer').innerHTML =
                '<p><small>Please <a href="#" onclick="switchTab(\'auth\'); return false;">log in or register</a> to view your profile, saved favourites, and ticket history.</small></p>';
        }
    }
    if (tabName === 'notifications') loadNotifications();
    if (tabName === 'emergency') loadEmergencyInfo();
    if (tabName === 'admin' && currentUser?.role === 'admin') loadAdminDashboard();
}

function toggleLargeText() {
    document.body.classList.toggle('large-text');
}

function toggleHighContrast() {
    document.body.classList.toggle('high-contrast');
}

function speakSummary() {
    if (!('speechSynthesis' in window)) {
        alert('Text-to-speech is not supported in this browser.');
        return;
    }
    window.speechSynthesis.cancel();
    const nearest = allBuses[0];
    const msgText = nearest
        ? `Namma Bengaluru Smart Transit Voice Guide. Nearest active vehicle is ${nearest.routeNumber}, bus ${nearest.busNumber}, currently ${nearest.currentLocationText}, with ${nearest.crowdPrediction.level} crowd level.`
        : 'Welcome to Namma Bengaluru Smart Transit System. Use the sidebar to search routes, optimize your trip, or book tickets.';
    const utterance = new SpeechSynthesisUtterance(msgText);
    utterance.lang = 'en-IN';
    window.speechSynthesis.speak(utterance);
}

// ==========================================
// AUTHENTICATION
// ==========================================
async function registerUser() {
    const res = await fetch(`${API}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: document.getElementById('regName').value,
            email: document.getElementById('regEmail').value,
            phone: document.getElementById('regPhone').value,
            password: document.getElementById('regPassword').value
        })
    });
    const data = await res.json();
    alert(data.message || data.error);
}

async function loginUser() {
    const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            email: document.getElementById('loginEmail').value,
            password: document.getElementById('loginPassword').value
        })
    });
    const data = await res.json();
    if (data.token) {
        token = data.token;
        currentUser = data.user;
        localStorage.setItem('transit_token', token);
        localStorage.setItem('transit_user', JSON.stringify(currentUser));
        updateAuthUI();
        switchTab(currentUser?.role === 'admin' ? 'admin' : 'dashboard');
    } else {
        alert(data.error);
    }
}

function logout() {
    token = '';
    currentUser = null;
    localStorage.removeItem('transit_token');
    localStorage.removeItem('transit_user');
    updateAuthUI();
    switchTab('live-map');
}

function updateAuthUI() {
    if (token && currentUser) {
        document.getElementById('sidebarUserName').innerText = currentUser.name;
        document.getElementById('sidebarUserRole').innerText = currentUser.role.toUpperCase();
        document.getElementById('authOpenBtn').style.display = 'none';
        document.getElementById('logoutBtn').style.display = 'block';
        document.getElementById('adminNavBtn').style.display = currentUser.role === 'admin' ? 'block' : 'none';

        if (currentUser.accessibilityNeeds?.largeText) document.body.classList.add('large-text');
        if (currentUser.accessibilityNeeds?.highContrast) document.body.classList.add('high-contrast');
    } else {
        document.getElementById('sidebarUserName').innerText = 'Guest Passenger';
        document.getElementById('sidebarUserRole').innerText = 'Log in for booking & SOS';
        document.getElementById('authOpenBtn').style.display = 'block';
        document.getElementById('logoutBtn').style.display = 'none';
        document.getElementById('adminNavBtn').style.display = 'none';
    }
}

// ==========================================
// LIVE GPS TRACKING & NEARBY RADAR
// ==========================================
function detectUserLocation() {
    if (!navigator.geolocation) {
        alert('Geolocation not supported.');
        return;
    }
    navigator.geolocation.getCurrentPosition(
        (pos) => {
            const { latitude, longitude } = pos.coords;
            if (latitude >= 12.70 && latitude <= 13.30 && longitude >= 77.35 && longitude <= 77.85) {
                userLat = latitude;
                userLng = longitude;
                document.getElementById('gpsStatusLabel').innerText = `Real GPS: ${userLat.toFixed(4)}, ${userLng.toFixed(4)}`;
            } else {
                userLat = 12.9177;
                userLng = 77.6238;
                document.getElementById('gpsStatusLabel').innerText = 'Outside Bengaluru — Using Central Silk Board Hub';
            }
            if (userMarker) userMarker.setLatLng([userLat, userLng]).openPopup();
            if (map) map.setView([userLat, userLng], 13);
            refreshNearby();
        },
        () => alert('Location permission denied. Using Bengaluru hub coordinates.')
    );
}

function setPresetHub() {
    const [lat, lng] = document.getElementById('hubSelector').value.split(',').map(Number);
    const label = document.getElementById('hubSelector').selectedOptions[0].text;
    userLat = lat;
    userLng = lng;
    document.getElementById('gpsStatusLabel').innerText = label;
    if (userMarker) userMarker.setLatLng([userLat, userLng]).setPopupContent(`<b>${label}</b>`).openPopup();
    if (map) map.setView([userLat, userLng], 13);
    refreshNearby();
}

async function refreshLiveMapAndBuses() {
    try {
        const res = await fetch(`${API}/transit/buses/live`);
        if (!res.ok) return;
        allBuses = await res.json();

        if (map && typeof L !== 'undefined') {
            allBuses.forEach(b => {
                const popupHtml = `
                    <b>${b.routeNumber} (${b.busNumber})</b><br>
                    Type: ${b.vehicleType}<br>
                    Status: ${b.currentLocationText}<br>
                    Next Stop: <b>${b.nextStopName}</b> (ETA: ${b.etaNextStopMins} min)<br>
                    Crowd: <b>${b.crowdPrediction.level}</b> (${b.crowdPrediction.occupancyPct}%)
                `;
                if (busMarkers[b.busNumber]) {
                    busMarkers[b.busNumber].setLatLng([b.lat, b.lng]).setPopupContent(popupHtml);
                } else {
                    busMarkers[b.busNumber] = L.marker([b.lat, b.lng]).addTo(map).bindPopup(popupHtml);
                }
            });
        }
        refreshNearby();
    } catch (err) {
        console.error('Live feed error:', err);
    }
}

async function refreshNearby() {
    const res = await fetch(`${API}/transit/nearby?lat=${userLat}&lng=${userLng}&radius=8`);
    if (!res.ok) return;
    const data = await res.json();

    document.getElementById('nearbyBusesContainer').innerHTML = data.nearbyBuses.length === 0
        ? '<small>No active buses within 8 km.</small>'
        : data.nearbyBuses.map(b => `
            <div class="list-item">
                <div style="display:flex; justify-content:space-between;">
                    <strong>${b.routeNumber} • ${b.busNumber}</strong>
                    <span class="crowd-badge crowd-${b.crowdPrediction.level}">${b.crowdPrediction.level} (${b.crowdPrediction.occupancyPct}%)</span>
                </div>
                <small><b>${b.distanceKm} km away</b> (~${b.etaMins} min) • ${b.wheelchairAccessible ? '♿ Accessible' : ''}</small><br>
                <small>${b.currentLocationText}</small>
            </div>
        `).join('');

    document.getElementById('nearbyStopsContainer').innerHTML = data.nearbyStops.map(s => `
        <div class="list-item">
            <div style="display:flex; justify-content:space-between;">
                <strong>🚏 ${s.name}</strong>
                ${token ? `<button class="btn-secondary" style="padding:2px 6px; font-size:0.72rem;" onclick="toggleFavStop('${s.name}')">★ Save</button>` : ''}
            </div>
            <small>${s.distanceKm} km (~${s.walkMins} min walk) • Routes: ${s.routes.join(', ')}</small>
        </div>
    `).join('');
}

// ==========================================
// ROUTES, CROWD PREDICTION & AI OPTIMIZER
// ==========================================
async function loadRoutes() {
    const q = document.getElementById('routeSearchInput').value;
    const wheelchairOnly = document.getElementById('wheelchairFilter').checked;
    const res = await fetch(`${API}/transit/routes?q=${encodeURIComponent(q)}`);
    if (!res.ok) return;
    allRoutes = await res.json();
    if (!q.trim()) masterRoutes = allRoutes;

    populateStopDropdowns();

    const filtered = wheelchairOnly
        ? allRoutes.filter(r => r.availableBuses.some(b => b.wheelchairAccessible))
        : allRoutes;

    document.getElementById('routesListContainer').innerHTML = filtered.map(r => `
        <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong>${r.routeNumber} (${r.mode}) • ${r.source} ⇄ ${r.destination}</strong>
                ${token ? `<button class="btn-secondary" style="padding:3px 8px; font-size:0.75rem;" onclick="toggleFavRoute('${r._id}')">★ Favourite</button>` : ''}
            </div>
            <p style="font-size:0.85rem; margin:0.4rem 0;">
                <b>Distance:</b> ${r.distanceKm} km | <b>Est. Time:</b> ${r.estimatedTravelMins} mins | <b>Status:</b> ${r.serviceStatus}<br>
                <b>Timings:</b> ${r.schedule.firstBus} – ${r.schedule.lastBus} (Every ${r.schedule.frequencyMins}m)
            </p>
            <div style="font-size:0.8rem; color:var(--muted); margin-bottom:0.6rem;">
                <b>Stops:</b> ${r.stops.map(s => s.name).join(' → ')}
            </div>
            <div>
                <strong style="font-size:0.85rem;">Live Vehicles & Crowd Prediction:</strong>
                ${r.availableBuses.map(b => `
                    <div class="list-item" style="margin-top:0.4rem; padding:0.5rem;">
                        <div style="display:flex; justify-content:space-between;">
                            <span><b>${b.busNumber}</b> (${b.vehicleType}) ${b.wheelchairAccessible ? '♿' : ''}</span>
                            <span class="crowd-badge crowd-${b.crowdPrediction.level}">${b.crowdPrediction.level} Crowd</span>
                        </div>
                        <small>Occupancy: ${b.currentOccupancy}/${b.capacity} (${b.crowdPrediction.availableSeats} seats free)</small>
                    </div>
                `).join('')}
            </div>
            <button class="btn-primary" style="margin-top:0.6rem; width:100%;" onclick="quickBookRoute('${r._id}')">
                ${r.mode === 'METRO' ? '🚇 Book Namma Metro QR Ticket' : '🚌 Book Bus Ticket'}
            </button>
        </div>
    `).join('');
}

function populateStopDropdowns() {
    const sourceRoutes = masterRoutes.length > 0 ? masterRoutes : allRoutes;
    if (sourceRoutes.length === 0) return;
    const stopSet = new Set();
    sourceRoutes.forEach(r => r.stops.forEach(s => stopSet.add(s.name)));
    const sortedStops = Array.from(stopSet).sort((a, b) => a.localeCompare(b));
    const stopOptions = sortedStops.map(name => `<option value="${name}">${name}</option>`).join('');

    const optFrom = document.getElementById('optFromSelect');
    const optTo = document.getElementById('optToSelect');
    if (optFrom.options.length === 0) {
        optFrom.innerHTML = stopOptions;
        optTo.innerHTML = stopOptions;
        if (optTo.options.length > 3) optTo.selectedIndex = 3;
    }

    const bookRoute = document.getElementById('bookRouteSelect');
    if (bookRoute.options.length === 0) {
        renderBookingRouteOptions();
    }
}

async function runRouteOptimizer() {
    const from = document.getElementById('optFromSelect').value;
    const to = document.getElementById('optToSelect').value;
    const preference = document.getElementById('optPrefSelect').value;
    const wheelchair = document.getElementById('optWheelchair').checked;

    const res = await fetch(`${API}/transit/optimize?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&preference=${preference}&wheelchair=${wheelchair}`);
    const data = await res.json();

    const container = document.getElementById('optimizerResultsContainer');
    if (data.error) {
        container.innerHTML = `<div class="card" style="color:red;">${data.error}</div>`;
        return;
    }
    if (data.recommendations.length === 0) {
        container.innerHTML = `<div class="card">No matching route found for your criteria.</div>`;
        return;
    }

    container.innerHTML = data.recommendations.map((rec, idx) => `
        <div class="card" style="margin-top:0.8rem; border-left: 5px solid ${idx === 0 ? '#0f766e' : '#64748b'};">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong>${idx === 0 ? '⭐ AI Best Match • ' : ''}${rec.type} (${rec.transfers} Transfers)</strong>
                <span><b>${rec.totalTimeMins} mins</b> • ${rec.totalDistanceKm} km</span>
            </div>
            <p style="font-size:0.88rem; margin:0.4rem 0;">
                <b>Recommended Vehicle:</b> ${rec.recommendedBus} | <b>Traffic:</b> ${rec.trafficStatus} | <b>Crowd:</b> ${rec.crowdLevel} (${rec.occupancyPct}%)
            </p>
            ${rec.legs.map((l, i) => `
                <div class="list-item" style="padding:0.45rem;">
                    Leg ${i + 1}: Take <b>${l.routeNumber}</b> (${l.mode}) from <b>${l.from}</b> to <b>${l.to}</b> (~${l.estTimeMins} mins)
                </div>
            `).join('')}
        </div>
    `).join('');
}

// ==========================================
// TICKET BOOKING (BUS & METRO) & QR CODE GENERATION
// ==========================================
function setBookingMode(mode) {
    currentBookingMode = mode;
    document.querySelectorAll('.mode-pill').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    renderBookingRouteOptions();
}

function renderBookingRouteOptions(preferredRouteId = null) {
    const sourceRoutes = masterRoutes.length > 0 ? masterRoutes : allRoutes;
    const query = (document.getElementById('bookFilterInput')?.value || '').toLowerCase().trim();

    const filtered = sourceRoutes.filter(r => {
        if (currentBookingMode !== 'ALL' && r.mode !== currentBookingMode) return false;
        if (!query) return true;
        return r.routeNumber.toLowerCase().includes(query) ||
            r.source.toLowerCase().includes(query) ||
            r.destination.toLowerCase().includes(query) ||
            r.stops.some(s => s.name.toLowerCase().includes(query)) ||
            (r.availableBuses || []).some(b =>
                b.busNumber.toLowerCase().includes(query) ||
                (b.vehicleType || '').toLowerCase().includes(query)
            );
    });

    const bookRoute = document.getElementById('bookRouteSelect');
    if (filtered.length === 0) {
        bookRoute.innerHTML = '<option value="">No matching Metro line or BMTC route</option>';
        document.getElementById('bookBusSelect').innerHTML = '';
        document.getElementById('bookBoardingSelect').innerHTML = '';
        document.getElementById('bookDestSelect').innerHTML = '';
        document.getElementById('farePreviewBox').innerHTML = '<span style="color:#64748b;">No matching routes for your filter.</span>';
        return;
    }

    bookRoute.innerHTML = filtered.map(r =>
        `<option value="${r._id}">${r.mode === 'METRO' ? '🚇' : '🚌'} ${r.routeNumber}: ${r.source} - ${r.destination} (${r.stops.length} stops)</option>`
    ).join('');

    if (preferredRouteId && filtered.some(r => r._id === preferredRouteId)) {
        bookRoute.value = preferredRouteId;
    }
    updateBookingStopsAndBuses();
}

function quickBookRoute(routeId) {
    const filterEl = document.getElementById('bookFilterInput');
    if (filterEl) filterEl.value = '';
    const sourceRoutes = masterRoutes.length > 0 ? masterRoutes : allRoutes;
    const route = sourceRoutes.find(r => r._id === routeId);
    if (route) {
        setBookingMode(route.mode);
        renderBookingRouteOptions(routeId);
    }
    switchTab('book-ticket');
}

function updateBookingStopsAndBuses() {
    const sourceRoutes = masterRoutes.length > 0 ? masterRoutes : allRoutes;
    const routeId = document.getElementById('bookRouteSelect').value;
    const route = sourceRoutes.find(r => r._id === routeId);
    if (!route) return;

    const isMetro = route.mode === 'METRO';
    document.getElementById('bookRouteLabel').innerText = isMetro ? 'Select Metro Line' : 'Select Route / Metro Line';
    document.getElementById('bookBusLabel').innerText = isMetro ? 'Select Metro Train' : 'Select Bus / Metro Train';
    document.getElementById('bookBoardingLabel').innerText = isMetro ? 'Origin Metro Station' : 'Boarding Stop / Station';
    document.getElementById('bookDestLabel').innerText = isMetro ? 'Destination Metro Station' : 'Destination Stop / Station';

    const stopOpts = route.stops.map(s => `<option value="${s.name}">${s.name}</option>`).join('');
    document.getElementById('bookBoardingSelect').innerHTML = stopOpts;
    document.getElementById('bookDestSelect').innerHTML = stopOpts;
    document.getElementById('bookDestSelect').selectedIndex = route.stops.length - 1;

    document.getElementById('bookBusSelect').innerHTML = route.availableBuses.map(b =>
        `<option value="${b._id}">${b.busNumber} (${b.vehicleType} - ${b.crowdPrediction.level} Crowd)</option>`
    ).join('');

    updateBookingFarePreview();
}

async function updateBookingFarePreview() {
    const routeId = document.getElementById('bookRouteSelect').value;
    const busId = document.getElementById('bookBusSelect').value;
    const boardingStop = document.getElementById('bookBoardingSelect').value;
    const destinationStop = document.getElementById('bookDestSelect').value;
    const ticketType = document.getElementById('bookTicketTypeSelect').value;
    const passengers = Number(document.getElementById('bookPassengersSelect').value) || 1;
    const box = document.getElementById('farePreviewBox');

    if (!routeId || !boardingStop || !destinationStop) return;
    if (ticketType !== 'DAY_PASS' && boardingStop === destinationStop) {
        box.innerHTML = '<span style="color:#dc2626;">Please select different origin and destination stops/stations.</span>';
        return;
    }

    try {
        const params = new URLSearchParams({ routeId, busId, boardingStop, destinationStop, ticketType, passengers });
        const res = await fetch(`${API}/bookings/fare-preview?${params.toString()}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Fare preview failed');

        const badge = data.mode === 'METRO'
            ? '<span class="crowd-badge" style="background:#f3e8ff; color:#6b21a8;">🚇 NAMMA METRO</span>'
            : '<span class="crowd-badge crowd-Low">🚌 BMTC BUS</span>';
        box.innerHTML = `
            <div>${badge} <b>${ticketType.replace('_', ' ')}</b> • ${data.passengers} Passenger(s) • ${data.stopsCount} stop(s)</div>
            <div><b>Total Fare: ₹${data.totalFare}</b> <small>(₹${data.perPassengerFare} / person)</small></div>
        `;
    } catch (err) {
        console.error('Fare preview error:', err);
        const sourceRoutes = masterRoutes.length > 0 ? masterRoutes : allRoutes;
        const route = sourceRoutes.find(r => r._id === routeId);
        const perHead = route?.mode === 'METRO' ? 30 : 20;
        const total = ticketType === 'DAY_PASS' ? perHead * 3 * passengers : perHead * passengers;
        box.innerHTML = `<div><b>Estimated Fare: ₹${total}</b> <small>(${passengers} Passenger(s))</small></div>`;
    }
}

async function bookTicket() {
    if (!token) {
        alert('Please log in first to book a ticket.');
        switchTab('auth');
        return;
    }

    const routeId = document.getElementById('bookRouteSelect').value;
    const busId = document.getElementById('bookBusSelect').value;
    const boardingStop = document.getElementById('bookBoardingSelect').value;
    const destinationStop = document.getElementById('bookDestSelect').value;
    const ticketType = document.getElementById('bookTicketTypeSelect').value;
    const passengers = Number(document.getElementById('bookPassengersSelect').value);
    const journeyDate = document.getElementById('bookDateInput').value || new Date().toISOString().split('T')[0];

    const sourceRoutes = masterRoutes.length > 0 ? masterRoutes : allRoutes;
    const route = sourceRoutes.find(r => r._id === routeId);
    if (!route) return alert('Please select a valid route or Metro line.');

    const orderRes = await fetch(`${API}/bookings/create-order`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            transitType: route.mode === 'METRO' ? 'METRO' : 'BMTC',
            routeOrLine: route.routeNumber,
            fromStop: boardingStop,
            toStop: destinationStop,
            passengers,
            distanceKm: route.distanceKm || 8,
            routeId,
            busId,
            ticketType,
            journeyDate
        })
    });
    const orderData = await orderRes.json();
    if (!orderRes.ok) return alert(orderData.error || 'Could not initiate payment');

    async function completeBookingAndRenderTicket(paymentId, signature) {
        const verifyRes = await fetch(`${API}/bookings/verify-payment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                bookingId: orderData.bookingId,
                razorpay_payment_id: paymentId,
                razorpay_signature: signature
            })
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok) return alert(verifyData.error || 'Payment verification failed');

        const t = verifyData.ticket;
        const isMetro = t.transitType === 'METRO';
        document.getElementById('latestTicketBox').innerHTML = `
            <div class="ticket-card ${isMetro ? 'metro-ticket' : ''}" id="printableTicket">
                <div>
                    <h3 style="margin:0 0 0.4rem 0; color:${isMetro ? '#7e22ce' : '#0f766e'};">
                        ${isMetro ? '🚇 Namma Metro QR Ticket Confirmed!' : '🚌 BMTC Digital E-Ticket Confirmed!'}
                    </h3>
                    <strong>Ticket ID: ${t.ticketCode}</strong> • Fare: <b>₹${t.amountINR}</b> (${t.passengers} Pax)<br>
                    ${isMetro ? 'Metro Line' : 'Route'}: <b>${t.routeOrLine}</b><br>
                    From: <b>${t.fromStop}</b> → To: <b>${t.toStop}</b><br>
                    Valid Until: ${new Date(t.validUntil).toLocaleTimeString()}<br>
                    <button class="btn-secondary" style="margin-top:0.6rem;" onclick="window.print()">Download / Print QR Ticket</button>
                </div>
                <div style="background:#fff; padding:8px; border-radius:8px;">
                    <img src="${t.qrDataUrl}" alt="Ticket QR" style="width:110px; height:110px; display:block;" />
                </div>
            </div>
        `;

        if (currentUser?.role === 'admin') {
            loadAdminBookingAlerts();
        }
    }

    if (orderData.mockPayment) {
        await completeBookingAndRenderTicket(`pay_mock_${Date.now()}`, 'mock_signature');
        return;
    }

    const rzp = new Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'Namma Bengaluru Smart Transit',
        description: `${route.routeNumber}: ${boardingStop} → ${destinationStop}`,
        order_id: orderData.orderId,
        handler: async function (response) {
            await completeBookingAndRenderTicket(response.razorpay_payment_id, response.razorpay_signature);
        },
        theme: { color: '#2563eb' }
    });

    rzp.open();
}

// ==========================================
// PASSENGER DASHBOARD & FAVOURITES
// ==========================================
async function loadPassengerDashboard() {
    if (!token) return;
    const profRes = await fetch(`${API}/auth/profile`, { headers: { 'Authorization': `Bearer ${token}` } });
    if (profRes.status === 401) {
        alert('Session expired. Please log in again.');
        logout();
        switchTab('auth');
        return;
    }
    if (!profRes.ok) return;
    const user = await profRes.json();

    document.getElementById('profName').value = user.name || '';
    document.getElementById('profPhone').value = user.phone || '';
    document.getElementById('profEmergName').value = user.emergencyContact?.name || '';
    document.getElementById('profEmergPhone').value = user.emergencyContact?.phone || '';
    document.getElementById('profWheelchair').checked = Boolean(user.accessibilityNeeds?.wheelchairRequired);

    document.getElementById('favRoutesList').innerHTML = (user.favoriteRoutes || []).length === 0
        ? '<small>No favourite routes saved.</small>'
        : user.favoriteRoutes.map(r => `<div class="list-item"><b>${r.routeNumber}</b>: ${r.source} ⇄ ${r.destination}</div>`).join('');

    document.getElementById('favStopsList').innerHTML = (user.favoriteStops || []).length === 0
        ? '<small>No favourite stops saved.</small>'
        : user.favoriteStops.map(s => `<div class="list-item">🚏 ${s}</div>`).join('');

    const bookRes = await fetch(`${API}/bookings/my`, { headers: { 'Authorization': `Bearer ${token}` } });
    if (!bookRes.ok) return;
    const bookings = await bookRes.json();

    document.getElementById('bookingHistoryContainer').innerHTML = bookings.length === 0
        ? '<small>No journeys booked yet.</small>'
        : bookings.map(b => {
            const isMetro = (b.mode || b.routeId?.mode) === 'METRO';
            return `
            <div class="ticket-card ${isMetro ? 'metro-ticket' : ''}">
                <div>
                    <strong>${isMetro ? '🚇' : '🚌'} ${b.ticketCode}</strong> • <span class="crowd-badge crowd-${b.status === 'CONFIRMED' ? 'Low' : 'High'}">${b.status}</span>
                    <span class="crowd-badge" style="background:${isMetro ? '#f3e8ff' : '#e0f2fe'}; color:${isMetro ? '#6b21a8' : '#0369a1'};">${isMetro ? 'METRO' : 'BMTC'}</span><br>
                    ${isMetro ? 'Line' : 'Route'} <b>${b.routeId?.routeNumber}</b> (${b.busId?.busNumber}) • ₹${b.fare} (${b.passengers || 1} Pax • ${(b.ticketType || 'SINGLE').replace('_', ' ')})<br>
                    ${b.boardingStop} → ${b.destinationStop} (${b.journeyDate})<br>
                    ${b.status === 'CONFIRMED' ? `<button class="btn-danger" style="margin-top:0.5rem;" onclick="cancelBooking('${b._id}')">Cancel Ticket</button>` : ''}
                </div>
                <div id="hist-qr-${b._id}" style="background:#fff; padding:6px;"></div>
            </div>
        `;
        }).join('');

    bookings.forEach(b => {
        const el = document.getElementById(`hist-qr-${b._id}`);
        if (el) new QRCode(el, { text: b.qrData, width: 76, height: 76 });
    });
}

async function saveProfile() {
    const res = await fetch(`${API}/auth/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
            name: document.getElementById('profName').value,
            phone: document.getElementById('profPhone').value,
            emergencyContact: {
                name: document.getElementById('profEmergName').value,
                phone: document.getElementById('profEmergPhone').value
            },
            accessibilityNeeds: {
                wheelchairRequired: document.getElementById('profWheelchair').checked
            }
        })
    });
    const data = await res.json();
    alert(data.message || data.error);
}

async function toggleFavRoute(routeId) {
    await fetch(`${API}/auth/favorites/route/${routeId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    alert('Favourite routes updated!');
}

async function toggleFavStop(stopName) {
    await fetch(`${API}/auth/favorites/stop`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ stopName })
    });
    alert(`Saved ${stopName} to favourites!`);
}

async function cancelBooking(id) {
    await fetch(`${API}/bookings/${id}/cancel`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    loadPassengerDashboard();
}

// ==========================================
// NOTIFICATIONS & EMERGENCY SOS
// ==========================================
const BENGALURU_HELPLINES = [
    { label: 'National Emergency (Police / Fire / Ambulance)', number: '112' },
    { label: 'Bengaluru Traffic Police Helpline', number: '103' },
    { label: 'Women Helpline', number: '181' },
    { label: 'Child Helpline', number: '1098' },
    { label: 'Namma Metro (BMRCL) Helpline', number: '1800-425-1235' },
    { label: 'BMTC Helpline', number: '080-22483777' }
];

const FALLBACK_NEARBY_EMERGENCY = [
    { name: 'Mico Layout Police Station', type: 'Police Station', address: '16th Main Rd, Lakshmi Layout, BTM Layout 2nd Stage', distance: '1.8 km' },
    { name: 'Koramangala Police Station', type: 'Police Station', address: '8/A, 20th Main Rd, 6th Block, Koramangala', distance: '2.5 km' },
    { name: 'Jayanagar Police Station', type: 'Police Station', address: '156/1, 6th Main Rd, 4th Block, Jayanagar', distance: '3.4 km' },
    { name: 'St. John’s Medical College Hospital', type: 'Hospital', address: 'Sarjapur Rd, Koramangala', distance: '2.4 km' },
    { name: 'NIMHANS Emergency & Trauma Care', type: 'Hospital', address: 'Hosur Rd, Lakkasandra', distance: '3.1 km' },
    { name: 'Sri Sairam Hospital - BTM Layout', type: 'Hospital', address: '33, Bannerghatta Main Rd, BTM Layout 2nd Stage', distance: '2.1 km' }
];

async function loadNotifications() {
    const res = await fetch(`${API}/transit/notifications`);
    if (!res.ok) return;
    const notes = await res.json();
    document.getElementById('notificationsContainer').innerHTML = notes.map(n => `
        <div class="card" style="margin-bottom:0.75rem;">
            <span class="crowd-badge crowd-Moderate">${n.category}</span>
            <strong style="margin-left:0.5rem;">${n.title}</strong>
            <p style="margin:0.4rem 0 0 0; font-size:0.9rem;">${n.message || n.body || ''}</p>
        </div>
    `).join('');
}

async function loadEmergencyInfo() {
    const helplinesEl =
        document.getElementById('helplinesList') ||
        document.getElementById('helplinesContainer') ||
        document.getElementById('emergencyHelplinesList');

    const nearbyEl =
        document.getElementById('nearbyEmergencyServicesList') ||
        document.getElementById('nearbyEmergencyContainer') ||
        document.getElementById('nearbyEmergencyPlacesList');

    let helplines = BENGALURU_HELPLINES;
    let nearby = FALLBACK_NEARBY_EMERGENCY;

    try {
        const res = await fetch(`${API}/transit/emergency?lat=${userLat}&lng=${userLng}`);
        if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.helplines) && data.helplines.length) helplines = data.helplines;
            if (Array.isArray(data.nearby) && data.nearby.length) nearby = data.nearby;
        }
    } catch {
        // Use fallback Bengaluru helplines and nearby facilities
    }

    if (helplinesEl) {
        helplinesEl.innerHTML = helplines.map(h => `
            <div class="list-item" style="display:flex; justify-content:space-between; align-items:center;">
                <span>${h.label || h.name}</span>
                <a href="tel:${String(h.number).replace(/[^+\d]/g, '')}" style="font-weight:700;">${h.number}</a>
            </div>
        `).join('');
    }

    if (nearbyEl) {
        nearbyEl.innerHTML = nearby.map(place => `
            <div class="list-item">
                <div><b>${place.name}</b> <small>(${place.type || 'Emergency'})</small></div>
                <small style="color:var(--muted);">${place.address || ''}${place.distance ? ` • ${place.distance}` : ''}</small>
            </div>
        `).join('');
    }
}

async function triggerSOS() {
    if (!token) {
        alert('Please log in to send a live SOS alert with your location, or call 112 immediately.');
        switchTab('auth');
        return;
    }
    const res = await fetch(`${API}/transit/sos`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            lat: userLat,
            lng: userLng,
            type: document.getElementById('emergType')?.value || 'SOS_EMERGENCY',
            busNumber: document.getElementById('emergBusNo')?.value || '',
            message: document.getElementById('emergDesc')?.value || 'Emergency SOS triggered from Namma Bengaluru Smart Transit'
        })
    });
    const data = await res.json();
    alert(data.message || 'SOS alert sent to emergency contacts & transit control.');
}

// ==========================================
// ADMIN DASHBOARD
// ==========================================
function populateAdminSelects() {
    const routesSource = masterRoutes.length > 0 ? masterRoutes : allRoutes;
    const opts = routesSource
        .map(r => `<option value="${r._id}">${r.routeNumber} (${r.source} → ${r.destination})</option>`)
        .join('');

    const busRouteSelect = document.getElementById('newBusRouteId');
    const alertRouteSelect = document.getElementById('adminAlertRouteId');
    if (busRouteSelect) busRouteSelect.innerHTML = opts;
    if (alertRouteSelect) alertRouteSelect.innerHTML = opts;
}

async function loadAdminBookingAlerts() {
    const box = document.getElementById('adminBookingAlerts');
    if (!box) return;

    try {
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
        const res = await fetch(`${API}/transit/notifications`, { headers });
        if (!res.ok) {
            box.innerHTML = '<small>No booking alerts available.</small>';
            return;
        }
        const notes = await res.json();
        const bookingAlerts = Array.isArray(notes)
            ? notes.filter(n => n.category === 'BOOKING' || /booked/i.test(n.message || ''))
            : [];

        box.innerHTML = bookingAlerts.length === 0
            ? '<small>No ticket bookings recorded yet. Book a ticket as a passenger to see notifications here.</small>'
            : bookingAlerts.map(n => `
                <div class="list-item" style="margin-bottom:0.5rem;">
                    <strong>🎫 ${n.title || 'New Ticket Booked'}</strong> • <small>${new Date(n.createdAt || Date.now()).toLocaleString()}</small><br>
                    <span>${n.message}</span>
                </div>
            `).join('');
    } catch (err) {
        console.error('Admin booking alert error:', err);
        box.innerHTML = '<small>Failed to load booking alerts.</small>';
    }
}

async function loadAdminDashboard() {
    if (!token || currentUser?.role !== 'admin') return;

    if (!masterRoutes.length && !allRoutes.length) {
        await loadRoutes();
    }
    populateAdminSelects();
    await loadAdminBookingAlerts();

    let stats = {};
    try {
        const res = await fetch(`${API}/admin/stats`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) stats = await res.json();
    } catch (err) {
        console.error('Admin stats error:', err);
    }

    const totalRoutes = stats.totalRoutes ?? (masterRoutes.length || allRoutes.length || 0);
    const activeBuses = stats.activeBuses ?? allBuses.length ?? 0;
    const totalBuses = stats.totalBuses ?? activeBuses;
    const totalBookings = stats.totalBookings ?? 0;
    const openAlerts = stats.openAlerts ?? stats.sosCount ?? 0;

    const statsEl = document.getElementById('adminStatsRow') || document.getElementById('adminStatsContainer');
    if (statsEl) {
        statsEl.innerHTML = `
            <div class="card"><b>Active Buses:</b> ${activeBuses} / ${totalBuses}</div>
            <div class="card"><b>Total Routes:</b> ${totalRoutes}</div>
            <div class="card"><b>Bookings:</b> ${totalBookings}</div>
            <div class="card"><b>SOS Alerts:</b> ${openAlerts}</div>
        `;
    }

    const canvas = document.getElementById('occupancyChart');
    const occupancyData = Array.isArray(stats.busOccupancy) && stats.busOccupancy.length
        ? stats.busOccupancy
        : allBuses.map(b => ({
            busNumber: b.busNumber,
            occupancyPct: b.crowdPrediction?.occupancyPct ?? 0
        }));

    if (canvas && typeof Chart !== 'undefined' && occupancyData.length) {
        if (occupancyChartInstance) occupancyChartInstance.destroy();
        occupancyChartInstance = new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: {
                labels: occupancyData.map(b => b.busNumber),
                datasets: [{
                    label: 'Occupancy %',
                    data: occupancyData.map(b => b.occupancyPct)
                }]
            },
            options: { responsive: true, scales: { y: { beginAtZero: true, max: 100 } } }
        });
    }
}

async function adminAddBus() {
    const res = await fetch(`${API}/admin/buses`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            busNumber: document.getElementById('newBusNumber').value.trim(),
            vehicleType: document.getElementById('newBusType').value.trim(),
            routeId: document.getElementById('newBusRouteId').value,
            driverName: document.getElementById('newBusDriver').value.trim(),
            capacity: Number(document.getElementById('newBusCapacity').value) || 45,
            wheelchairAccessible: document.getElementById('newBusWheelchair').checked
        })
    });
    const data = await res.json();
    alert(data.message || data.error || 'Bus updated');
    if (res.ok) loadAdminDashboard();
}

async function adminUpdateRouteAlert() {
    const res = await fetch(`${API}/admin/routes/alert`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            routeId: document.getElementById('adminAlertRouteId').value,
            serviceStatus: document.getElementById('adminAlertStatus').value,
            message: document.getElementById('adminAlertMsg').value.trim()
        })
    });
    const data = await res.json();
    alert(data.message || data.error || 'Alert broadcast');
    if (res.ok) loadNotifications();
}

// ==========================================
// INITIALIZATION & POLLING
// ==========================================
updateAuthUI();
loadRoutes();
refreshLiveMapAndBuses();
loadEmergencyInfo();
setInterval(refreshLiveMapAndBuses, 10000);