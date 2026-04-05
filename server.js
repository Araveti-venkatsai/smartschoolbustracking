const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Make static assets and HTML available directly
app.use(express.static(path.join(__dirname)));

// Optional defaults for nav routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'login.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'login.html'));
});

// Serve dashboard page after login
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'src', 'index.html'));
});

// Compatibility route for /src/index.html if used directly
app.get('/src/index.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'src', 'index.html'));
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 5000;

// --- Bus Route Simulation Logic ---
const ROUTE_WAYPOINTS = [
  { lat: 17.9784, lng: 79.5941 },
  { lat: 17.9820, lng: 79.5980 },
  { lat: 17.9860, lng: 79.6010 },
  { lat: 17.9900, lng: 79.5970 },
  { lat: 17.9880, lng: 79.5910 },
  { lat: 17.9840, lng: 79.5870 },
  { lat: 17.9800, lng: 79.5890 },
  { lat: 17.9784, lng: 79.5941 },
];

function interpolate(a, b, t) {
  return {
    lat: a.lat + (b.lat - a.lat) * t,
    lng: a.lng + (b.lng - a.lng) * t,
  };
}

const ALERT_TYPES = [
  { type: 'Overspeeding', severity: 'red', message: 'Bus speed exceeded 60 km/h limit' },
  { type: 'Route Deviation', severity: 'yellow', message: 'Bus deviated from assigned route' },
  { type: 'Signal Loss', severity: 'red', message: 'GPS signal lost for 10 seconds' },
  { type: 'Harsh Braking', severity: 'yellow', message: 'Sudden brake event detected' },
  { type: 'Engine Idle', severity: 'yellow', message: 'Bus idling for more than 5 minutes' },
];

// Server State
let currentBusId = 'BUS-KA-04';
let bus = {
  id: currentBusId,
  position: ROUTE_WAYPOINTS[0],
  speed: 32,
  status: 'Moving',
  gpsSignal: 'Strong',
  lastUpdated: new Date(),
  waypointIndex: 0,
  interpolationT: 0,
};

let alerts = [];

// Simulation Interval (800ms)
setInterval(() => {
  let t = bus.interpolationT + 0.08;
  let wpIdx = bus.waypointIndex;

  if (t >= 1) {
    t = 0;
    wpIdx = (wpIdx + 1) % (ROUTE_WAYPOINTS.length - 1);
  }

  const from = ROUTE_WAYPOINTS[wpIdx];
  const to = ROUTE_WAYPOINTS[wpIdx + 1];
  const position = interpolate(from, to, t);

  const isStopped = Math.random() < 0.08;
  const speed = isStopped ? 0 : Math.floor(Math.random() * 20) + 25;

  bus = {
    ...bus,
    id: currentBusId,
    position,
    waypointIndex: wpIdx,
    interpolationT: t,
    speed,
    status: isStopped ? 'Stopped' : 'Moving',
    gpsSignal: Math.random() < 0.95 ? 'Strong' : 'Weak',
    lastUpdated: new Date(),
  };

  io.emit('busUpdate', bus);
}, 800);

// Alert Simulation Interval (15-25s)
setInterval(() => {
  const template = ALERT_TYPES[Math.floor(Math.random() * ALERT_TYPES.length)];
  const newAlert = {
    id: Date.now(),
    busId: currentBusId,
    ...template,
    timestamp: new Date(),
  };
  alerts = [newAlert, ...alerts].slice(0, 20);
  io.emit('newAlert', newAlert);
}, 20000);

// API Endpoints
app.get('/api/status', (req, res) => {
  res.json({ bus, alerts });
});

app.post('/api/alerts/clear', (req, res) => {
  const { id } = req.body;
  alerts = alerts.filter(a => a.id !== id);
  res.json({ success: true });
});

app.post('/api/alerts/clear-all', (req, res) => {
  alerts = [];
  res.json({ success: true });
});

app.post('/api/set-id', (req, res) => {
  const { id } = req.body;
  if (id) {
    currentBusId = id;
    bus.id = id;
    console.log(`Simulated Bus ID changed to: ${id}`);
    res.json({ success: true });
  } else {
    res.status(400).json({ error: 'ID is required' });
  }
});

server.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
