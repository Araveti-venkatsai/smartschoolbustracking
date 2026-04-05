// Initialize Map
var map = L.map('map').setView([17.9689, 79.5941], 13);

// OpenStreetMap
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: "© OpenStreetMap"
}).addTo(map);

// Locations lookup
var locations = {
    vaagdevi: { name: 'Vaagdevi College of Engineering', coords: [17.9500, 79.5500] },
    mgm:      { name: 'MGM Hospital, Hanamkonda',       coords: [17.9784, 79.5910] },
    rtc:      { name: 'RTC Cross Road',                 coords: [17.4400, 78.4982] },
    lbnagar:  { name: 'LB Nagar',                       coords: [17.3457, 78.5522] }
};

var marker1, marker2, routeLine, busMarker;
var speedInterval = null;
var timerInterval = null;
var timerSeconds = 0;
var alertCount = 0;

function ensureBusMarker(latlng) {
    var icon = L.divIcon({
        html: '<div style="width:30px;height:30px;border-radius:50%;background:#1d4ed8;border:2px solid white;box-shadow:0 2px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-size:18px;">🚌</div>',
        iconSize: [30, 30],
        iconAnchor: [15, 15],
        className: ''
    });

    if (!busMarker) {
        busMarker = L.marker(latlng || [17.9784, 79.5941], { icon }).addTo(map);
    } else {
        busMarker.setLatLng(latlng);
    }
}

// Set header date
var dateEl = document.getElementById('headerDate');
if (dateEl) {
    var now = new Date();
    dateEl.textContent = now.toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric'
    });
}

// ─── Show Route ───
function showRoute() {
    var fromKey = document.getElementById('from').value;
    var toKey = document.getElementById('to').value;

    if (fromKey === toKey) {
        alert('Please select different FROM and TO locations.');
        return;
    }

    var fromLoc = locations[fromKey];
    var toLoc = locations[toKey];

    // Clear old layers
    if (marker1) map.removeLayer(marker1);
    if (marker2) map.removeLayer(marker2);
    if (routeLine) map.removeLayer(routeLine);
    if (busMarker) map.removeLayer(busMarker);

    // Add markers
    marker1 = L.marker(fromLoc.coords).addTo(map)
        .bindPopup("From: " + fromLoc.name).openPopup();

    marker2 = L.marker(toLoc.coords).addTo(map)
        .bindPopup("To: " + toLoc.name);


    var fromLatLng = fromLoc.coords;
    var toLatLng = toLoc.coords;

    // Draw route line
    routeLine = L.polyline([fromLatLng, toLatLng], {
        color: '#4a6cf7',
        weight: 5,
        opacity: 0.85
    }).addTo(map);

    map.fitBounds(routeLine.getBounds(), { padding: [40, 40] });

    // Store coords for animateBus
    window._fromLatLng = fromLatLng;
    window._toLatLng = toLatLng;

    // Add / reset bus marker on the route
    ensureBusMarker(fromLatLng);

    // Start live simulation
    startSpeedSimulation();
    startTimer();
    updateBusStatus('Moving', 'Bus is in transit');
    addAlert('🟢', 'Route activated');
    addAlert('🚌', 'Bus departed from Vaagdevi College');

    // Animate bus along route
    animateBus();
}

// ─── Speed Simulation ───
function startSpeedSimulation() {
    if (speedInterval) clearInterval(speedInterval);

    updateSpeed(0);

    // Ramp up then fluctuate
    var rampStep = 0;
    speedInterval = setInterval(function () {
        rampStep++;
        var speed;

        if (rampStep <= 8) {
            // Accelerating
            speed = Math.round(rampStep * 5 + Math.random() * 3);
        } else {
            // Cruising with variance
            speed = Math.round(25 + Math.random() * 20);
        }

        // Occasional events
        if (rampStep === 15) {
            speed = 62;
            addAlert('🚨', 'Overspeeding detected — 62 km/h');
        }
        if (rampStep === 22) {
            speed = 8;
            addAlert('⚠️', 'Harsh braking detected');
        }
        if (rampStep === 30) {
            speed = 45;
            addAlert('📍', 'Approaching MGM Hospital');
        }

        updateSpeed(speed);
    }, 1500);
}

function updateSpeed(speed) {
    var speedEl = document.getElementById('speedValue');
    var barEl = document.getElementById('speedBar');

    speedEl.textContent = speed;

    var pct = Math.min((speed / 80) * 100, 100);
    barEl.style.width = pct + '%';

    if (speed > 50) {
        barEl.classList.add('warning');
    } else {
        barEl.classList.remove('warning');
    }
}

// ─── Timer ───
function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerSeconds = 0;
    updateTimerDisplay();

    timerInterval = setInterval(function () {
        timerSeconds++;
        updateTimerDisplay();
    }, 1000);
}

function updateTimerDisplay() {
    var h = String(Math.floor(timerSeconds / 3600)).padStart(2, '0');
    var m = String(Math.floor((timerSeconds % 3600) / 60)).padStart(2, '0');
    var s = String(timerSeconds % 60).padStart(2, '0');

    document.getElementById('lastUpdated').textContent = h + ':' + m + ':' + s;
    document.getElementById('agoText').textContent = timerSeconds + 's ago';
}

// ─── Bus Status ───
function updateBusStatus(status, sub) {
    var el = document.getElementById('busStatus');
    var subEl = document.getElementById('busStatusSub');
    el.textContent = status;
    subEl.textContent = sub;

    el.className = 'info-value';
    if (status === 'Moving') el.classList.add('green');
    else if (status === 'Stopped') el.classList.add('orange');
    else el.classList.add('red');
}

// ─── Alerts ───
function addAlert(icon, title) {
    // Support both src/index.html and public/index.html element IDs
    var list = document.getElementById('alertsList') || document.getElementById('alert-list');
    var badge = document.getElementById('alertBadge') || document.getElementById('alert-badge');
    var panelCount = document.getElementById('panel-alert-count');

    if (!list) return;

    // Remove "no alerts" message
    var noAlerts = list.querySelector('.no-alerts');
    if (noAlerts) noAlerts.remove();

    alertCount++;
    if (badge) badge.textContent = alertCount;
    if (panelCount) panelCount.textContent = alertCount;

    var now = new Date();
    var timeStr = now.toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', second: '2-digit'
    });

    // Determine severity styling
    var isRed = icon === '🚨' || icon === '❌';
    var sevClass = isRed ? 'red' : 'yellow';
    var sevLabel = isRed ? 'CRITICAL' : 'INFO';

    var item = document.createElement('div');
    item.className = 'alert-item';
    item.innerHTML =
        '<div class="alert-icon-wrap ' + sevClass + '">' + icon + '</div>' +
        '<div class="alert-body">' +
        '<div class="alert-title">' + title + ' <span class="sev ' + sevClass + '">' + sevLabel + '</span></div>' +
        '<div class="alert-meta"><span>⏱ ' + timeStr + '</span><span>BUS-KA-04</span></div>' +
        '</div>' +
        '<button class="alert-dismiss" onclick="this.parentElement.remove(); alertCount--; updateAlertBadges();">✕</button>';

    // Insert at top
    list.insertBefore(item, list.firstChild);
}

function updateAlertBadges() {
    var badge = document.getElementById('alertBadge') || document.getElementById('alert-badge');
    var panelCount = document.getElementById('panel-alert-count');
    if (badge) badge.textContent = alertCount;
    if (panelCount) panelCount.textContent = alertCount;
}

function clearAlerts() {
    var list = document.getElementById('alertsList') || document.getElementById('alert-list');
    if (list) list.innerHTML = '<div class="no-alerts">No alerts yet. Click "Show Route" to start.</div>';
    alertCount = 0;
    updateAlertBadges();
}

// ─── Animate Bus Along Route ───
function animateBus() {
    if (!busMarker) return;

    var from = window._fromLatLng;
    var to = window._toLatLng;
    if (!from || !to) return;

    var steps = 60;
    var current = 0;
    var latStep = (to[0] - from[0]) / steps;
    var lngStep = (to[1] - from[1]) / steps;

    var animInterval = setInterval(function () {
        current++;
        if (current >= steps) {
            clearInterval(animInterval);
            if (speedInterval) clearInterval(speedInterval);
            updateSpeed(0);
            updateBusStatus('Arrived', 'Reached destination');
            addAlert('✅', 'Bus arrived at destination');
            return;
        }

        var lat = from[0] + latStep * current;
        var lng = from[1] + lngStep * current;
        ensureBusMarker([lat, lng]);
        // Map auto-panning is now handled exclusively by the server updates 
        // to prevent movement conflicts.
    }, 1500);
}

// ─── Passengers Feature ───
var passengerData = [
    { name: "Arjun Reddy", id: "STU-2024-001", status: "Boarded", time: "08:15 AM", avatar: "👤" },
    { name: "Priya Sharma", id: "STU-2024-012", status: "Boarded", time: "08:18 AM", avatar: "👤" },
    { name: "Siddharth Jain", id: "STU-2024-045", status: "Boarded", time: "08:22 AM", avatar: "👤" },
    { name: "Kavya Menon", id: "STU-2024-089", status: "Boarded", time: "08:30 AM", avatar: "👤" },
    { name: "Rahul Das", id: "STU-2024-105", status: "Boarded", time: "08:35 AM", avatar: "👤" }
];

function togglePassengers() {
    var panel = document.getElementById('passengerPanel');
    var btn = document.getElementById('passengersBtn');
    var list = document.getElementById('passengerList');

    if (panel.style.display === 'block') {
        panel.style.display = 'none';
        btn.textContent = 'Show Passengers';
    } else {
        panel.style.display = 'block';
        btn.textContent = 'Hide Passengers';
        
        // Populate list if empty
        if (list.children.length === 0) {
            list.innerHTML = passengerData.map(function(p) {
                return '<div class="passenger-item">' +
                    '<div class="passenger-icon">' + p.avatar + '</div>' +
                    '<div class="passenger-info">' +
                        '<div class="p-name">' + p.name + '</div>' +
                        '<div class="p-id">' + p.id + ' • ' + p.time + '</div>' +
                    '</div>' +
                    '<div class="p-status">' + p.status + '</div>' +
                '</div>';
            }).join('');
        }
    }
}