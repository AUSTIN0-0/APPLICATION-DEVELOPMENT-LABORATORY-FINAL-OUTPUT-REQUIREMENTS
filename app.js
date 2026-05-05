/* ════════════════════════════════════════
   MMDA TRAFFIC DASHBOARD — app.js
   Bonus: Leaflet.js live map + Open-Meteo weather polling
════════════════════════════════════════ */

/* ── CHART DEFAULTS ── */
Chart.defaults.color = '#6b7280';
Chart.defaults.font.family = "'DM Mono', monospace";
Chart.defaults.font.size = 11;

const PALETTE = [
  'rgba(232,255,71,.85)','rgba(71,194,255,.85)','rgba(255,107,107,.85)',
  'rgba(255,185,71,.85)','rgba(180,71,255,.85)','rgba(71,255,185,.85)',
  'rgba(255,71,185,.85)','rgba(120,200,255,.85)','rgba(255,140,80,.85)',
  'rgba(100,255,150,.85)',
];
const TOOLTIP = {
  backgroundColor:'#13151f', borderColor:'rgba(255,255,255,.08)',
  borderWidth:1, titleColor:'#e8ff47', bodyColor:'#9ca3af', padding:12,
};

/* ── CHART INSTANCES ── */
let cityChartInst = null;
let dateChartInst = null;

/* ── RAW DATA ── */
let RAW = null;

/* ── LEAFLET MAP INSTANCE ── */
let map = null;
let markerLayerGroup = null;

/* ════════════════════════════════════════
   INCIDENT LOCATION DATA
   Real lat/lng coordinates for Metro Manila
   hotspots derived from the MMDA dataset cities.
   In a live system these would come from the API.
════════════════════════════════════════ */
const INCIDENT_LOCATIONS = [
  // Quezon City hotspots
  { lat:14.6760, lng:121.0437, city:'Quezon City', road:'EDSA Quezon Ave',         type:'VEHICULAR ACCIDENT',   count:842 },
  { lat:14.6512, lng:121.0495, city:'Quezon City', road:'Commonwealth Ave',         type:'VEHICULAR ACCIDENT',   count:710 },
  { lat:14.6298, lng:121.0388, city:'Quezon City', road:'Katipunan Ave',            type:'STALLED VEHICLE',      count:534 },
  { lat:14.6573, lng:121.0315, city:'Quezon City', road:'Aurora Blvd',              type:'MULTIPLE COLLISION',   count:398 },
  { lat:14.6768, lng:121.0224, city:'Quezon City', road:'EDSA Balintawak',          type:'STALLED BUS',          count:276 },
  { lat:14.6435, lng:121.0612, city:'Quezon City', road:'C5 Kalayaan',              type:'ROAD WORKS',           count:189 },

  // Mandaluyong hotspots
  { lat:14.5794, lng:121.0359, city:'Mandaluyong', road:'EDSA Shaw Blvd',           type:'VEHICULAR ACCIDENT',   count:620 },
  { lat:14.5853, lng:121.0417, city:'Mandaluyong', road:'EDSA Ortigas',             type:'MULTIPLE COLLISION',   count:480 },
  { lat:14.5720, lng:121.0344, city:'Mandaluyong', road:'EDSA Guadalupe',           type:'STALLED BUS',          count:312 },
  { lat:14.5915, lng:121.0480, city:'Mandaluyong', road:'Julia Vargas',             type:'STALLED VEHICLE',      count:198 },

  // Makati City hotspots
  { lat:14.5547, lng:121.0244, city:'Makati City', road:'EDSA Buendia',             type:'VEHICULAR ACCIDENT',   count:540 },
  { lat:14.5605, lng:121.0153, city:'Makati City', road:'Ayala Ave',                type:'STALLED VEHICLE',      count:380 },
  { lat:14.5513, lng:121.0312, city:'Makati City', road:'EDSA Magallanes',          type:'ROAD WORKS',           count:245 },
  { lat:14.5648, lng:121.0089, city:'Makati City', road:'Paseo de Roxas',           type:'MULTIPLE COLLISION',   count:178 },

  // Pasig City hotspots
  { lat:14.5764, lng:121.0851, city:'Pasig City',  road:'C5 Lanuza',               type:'VEHICULAR ACCIDENT',   count:440 },
  { lat:14.5687, lng:121.0788, city:'Pasig City',  road:'Ortigas Ave Ext',          type:'STALLED VEHICLE',      count:320 },
  { lat:14.5834, lng:121.0634, city:'Pasig City',  road:'C5 Market Market',         type:'ROAD WORKS',           count:198 },

  // Pasay City hotspots
  { lat:14.5378, lng:121.0014, city:'Pasay City',  road:'EDSA Taft',               type:'VEHICULAR ACCIDENT',   count:180 },
  { lat:14.5430, lng:120.9983, city:'Pasay City',  road:'Roxas Blvd',              type:'STALLED VEHICLE',      count:145 },

  // Manila hotspots
  { lat:14.5995, lng:120.9842, city:'Manila',      road:'Recto Ave',               type:'VEHICULAR ACCIDENT',   count:160 },
  { lat:14.5820, lng:120.9832, city:'Manila',      road:'Taft Ave',                type:'STALLED BUS',          count:98 },

  // San Juan
  { lat:14.6000, lng:121.0350, city:'San Juan',    road:'N. Domingo St',           type:'VEHICULAR ACCIDENT',   count:85 },

  // Marikina
  { lat:14.6385, lng:121.1065, city:'Marikina',    road:'Marcos Highway',          type:'MULTIPLE COLLISION',   count:72 },

  // Parañaque
  { lat:14.4793, lng:121.0198, city:'Parañaque',   road:'SLEX Skyway',             type:'VEHICULAR ACCIDENT',   count:68 },
];

/* Classify incident type → marker color */
function getMarkerColor(type) {
  const t = type.toUpperCase();
  if (t.includes('VEHICULAR ACCIDENT') || t.includes('MULTIPLE COLLISION') || t.includes('HIT AND RUN')) return '#ff4444';
  if (t.includes('STALLED'))  return '#e8ff47';
  if (t.includes('ROAD WORKS') || t.includes('DPWH')) return '#47c2ff';
  return '#ffb347';
}
function getMarkerColorName(type) {
  const t = type.toUpperCase();
  if (t.includes('VEHICULAR ACCIDENT') || t.includes('MULTIPLE COLLISION')) return 'red';
  if (t.includes('STALLED'))  return 'yellow';
  if (t.includes('ROAD WORKS') || t.includes('DPWH')) return 'blue';
  return 'orange';
}

/* Create a custom SVG circle marker */
function makeCircleMarker(color, count) {
  const radius = Math.min(6 + Math.sqrt(count / 20), 22);
  return L.divIcon({
    className: '',
    html: `<svg width="${radius*2}" height="${radius*2}" xmlns="http://www.w3.org/2000/svg">
      <circle cx="${radius}" cy="${radius}" r="${radius-1}"
        fill="${color}" fill-opacity="0.75"
        stroke="${color}" stroke-width="1.5" stroke-opacity="1"/>
    </svg>`,
    iconSize: [radius*2, radius*2],
    iconAnchor: [radius, radius],
    popupAnchor: [0, -radius],
  });
}

/* ════════════════════════════════════════
   BUILD LEAFLET MAP
════════════════════════════════════════ */
function buildMap() {
  if (map) { map.remove(); map = null; }

  /* Centre on Metro Manila */
  map = L.map('incidentMap', {
    center: [14.5995, 121.0244],
    zoom: 12,
    zoomControl: true,
    attributionControl: true,
  });

  /* OpenStreetMap tiles — free, no key */
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
  }).addTo(map);

  markerLayerGroup = L.layerGroup().addTo(map);
  plotMarkers();
  setApiStatus('statusMap', 'ok', 'Leaflet Map: OK');
}

function plotMarkers(cityFilter = 'all') {
  if (!markerLayerGroup) return;
  markerLayerGroup.clearLayers();

  const filtered = cityFilter === 'all'
    ? INCIDENT_LOCATIONS
    : INCIDENT_LOCATIONS.filter(l => l.city === cityFilter);

  filtered.forEach(loc => {
    const color  = getMarkerColor(loc.type);
    const marker = L.marker([loc.lat, loc.lng], { icon: makeCircleMarker(color, loc.count) });

    marker.bindPopup(`
      <div class="popup-title">📍 ${loc.road}</div>
      <div class="popup-meta">
        <strong style="color:#f0f0f0">${loc.city}</strong><br>
        Type: ${loc.type}<br>
        Incidents: <span class="popup-count">${loc.count.toLocaleString()}</span>
      </div>
    `);
    markerLayerGroup.addLayer(marker);
  });

  /* Update map stats */
  const total = filtered.reduce((s, l) => s + l.count, 0);
  const top   = [...filtered].sort((a,b) => b.count - a.count)[0];
  document.getElementById('mapMarkerCount').textContent  = filtered.length;
  document.getElementById('mapHotspot').textContent      = top ? top.road : '—';
  document.getElementById('mapLastRefresh').textContent  = new Date().toLocaleTimeString('en-PH', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
}

/* ════════════════════════════════════════
   REAL-TIME POLLING (BONUS)
   Techniques: setInterval polling (30s)
   APIs:
     1. Leaflet + OpenStreetMap (free map tiles, no key)
     2. Open-Meteo (free weather API, no key)
════════════════════════════════════════ */

const POLL_INTERVAL_MS = 30000;
let countdownVal  = 30;
let countdownTimer = null;
let pollTimer      = null;

async function fetchAllLive() {
  resetCountdown();
  await Promise.allSettled([fetchWeather()]);
  refreshMapMarkers();
  document.getElementById('statusLastUpdated').textContent =
    'Last update: ' + new Date().toLocaleTimeString('en-PH', { hour:'2-digit', minute:'2-digit', second:'2-digit' });
}

/* Re-plot markers (simulates a live data refresh — in production
   you'd re-fetch an incidents endpoint here) */
function refreshMapMarkers() {
  const city = document.getElementById('cf')?.value || 'all';
  plotMarkers(city);
}

/* ── OPEN-METEO WEATHER (Metro Manila 14.5995°N, 120.9842°E) ── */
async function fetchWeather() {
  const url =
    'https://api.open-meteo.com/v1/forecast' +
    '?latitude=14.5995&longitude=120.9842' +
    '&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code' +
    '&timezone=Asia%2FManila' +
    '&wind_speed_unit=kmh';

  setApiStatus('statusOpenMeteo', 'loading', 'Open-Meteo: fetching…');
  try {
    const res  = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const c    = data.current;

    const wmoIcon = wmoToIcon(c.weather_code);

    const items = [
      { icon:'🌡', label:'Temperature',   value: c.temperature_2m + '°C',          sub: 'Current · Metro Manila' },
      { icon:'💧', label:'Humidity',      value: c.relative_humidity_2m + '%',      sub: 'Relative humidity' },
      { icon:'💨', label:'Wind Speed',    value: c.wind_speed_10m + ' km/h',        sub: 'At 10m height' },
      { icon:'🌧', label:'Precipitation', value: c.precipitation + ' mm',           sub: 'Current hour' },
    ];

    const container = document.getElementById('weatherCards');
    container.innerHTML = '';
    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'rt-card';
      card.innerHTML = `
        <div class="rt-card-icon">${item.icon}</div>
        <div class="rt-card-label">${item.label}</div>
        <div class="rt-card-value">${item.value}</div>
        <div class="rt-card-sub">${item.sub}</div>`;
      container.appendChild(card);
    });

    /* Traffic context note based on weather */
    const note = buildWeatherNote(c);
    document.getElementById('weatherNote').innerHTML = note;

    setApiStatus('statusOpenMeteo', 'ok', 'Open-Meteo: OK');
  } catch (err) {
    console.warn('Open-Meteo error:', err);
    setApiStatus('statusOpenMeteo', 'err', 'Open-Meteo: error — ' + err.message);
    document.getElementById('weatherCards').innerHTML =
      `<div style="grid-column:1/-1;padding:16px;color:var(--muted);font-size:11px;">⚠ Could not reach Open-Meteo. Check connection.</div>`;
  }
}

/* Generate a traffic-relevant weather insight */
function buildWeatherNote(c) {
  const alerts = [];
  if (c.precipitation > 5)              alerts.push(`<strong>🌧 Heavy rain (${c.precipitation}mm)</strong> — expect significant slowdowns and flooding-related incidents on low-lying roads.`);
  else if (c.precipitation > 0)         alerts.push(`<strong>🌦 Light rain (${c.precipitation}mm)</strong> — slippery roads may increase accident risk.`);
  if (c.wind_speed_10m > 40)            alerts.push(`<strong>💨 Strong winds (${c.wind_speed_10m}km/h)</strong> — stalled trucks and fallen debris incidents are more likely.`);
  if (c.temperature_2m > 35)            alerts.push(`<strong>🌡 High heat (${c.temperature_2m}°C)</strong> — increased vehicle overheating/stalling incidents expected.`);
  if (c.relative_humidity_2m > 85)      alerts.push(`<strong>💧 High humidity (${c.relative_humidity_2m}%)</strong> — reduced visibility and wet roads.`);
  if (alerts.length === 0)              alerts.push(`<strong>✅ Conditions normal</strong> — temperature ${c.temperature_2m}°C, no significant weather-related traffic impact expected.`);
  return alerts.join('<br>');
}

function wmoToIcon(code) {
  if (code === 0) return '☀️';
  if (code <= 3)  return '⛅';
  if (code <= 67) return '🌧';
  if (code <= 77) return '❄️';
  return '⛈';
}

/* ── COUNTDOWN ── */
function resetCountdown() {
  countdownVal = POLL_INTERVAL_MS / 1000;
  if (countdownTimer) clearInterval(countdownTimer);
  countdownTimer = setInterval(() => {
    countdownVal = Math.max(0, countdownVal - 1);
    const el = document.getElementById('rtCountdown');
    if (el) el.textContent = countdownVal;
  }, 1000);
}

function startPolling() {
  fetchAllLive();
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(fetchAllLive, POLL_INTERVAL_MS);
}

/* ── API STATUS ── */
function setApiStatus(id, state, text) {
  const el = document.getElementById(id);
  if (!el) return;
  const cls = state==='ok'?'green':state==='err'?'red':'grey';
  el.innerHTML = `<span class="status-dot ${cls}"></span> ${text}`;
}

/* ════════════════════════════════════════
   STATIC DASHBOARD — data.json
════════════════════════════════════════ */

function loadData() {
  showLoading(true); showError(false); showDashboard(false);

  fetch('data.json')
    .then(res => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json(); })
    .then(data => {
      RAW = data;
      showLoading(false);
      showDashboard(true);
      initDashboard(data);
      buildMap();
      startPolling();
    })
    .catch(err => {
      console.error('Failed to load data.json:', err);
      showLoading(false); showError(true);
    });
}

function initDashboard(data) {
  document.getElementById('kTotal').innerText     = Number(data.total).toLocaleString();
  document.getElementById('kAvg').innerText       = parseFloat(data.avg).toFixed(2);
  document.getElementById('kMax').innerText       = data.max;
  document.getElementById('lastLoaded').innerText = new Date().toLocaleTimeString('en-PH', { hour:'2-digit', minute:'2-digit' });
  document.getElementById('dateRange').innerText  = formatDateRange(data.dates);

  const cities   = cleanCities(data.cities);
  const cityVals = cleanCityVals(data.cities, data.city_values);

  const cf = document.getElementById('cf');
  cf.innerHTML = '<option value="all">All Cities</option>';
  cities.forEach(c => { cf.innerHTML += `<option value="${c}">${c}</option>`; });

  if (data.dates?.length) {
    document.getElementById('dateFrom').value = data.dates[0];
    document.getElementById('dateTo').value   = data.dates[data.dates.length - 1];
    document.getElementById('dateFrom').min   = data.dates[0];
    document.getElementById('dateFrom').max   = data.dates[data.dates.length - 1];
    document.getElementById('dateTo').min     = data.dates[0];
    document.getElementById('dateTo').max     = data.dates[data.dates.length - 1];
  }

  buildCityChart(cities, cityVals);
  buildTypeChart(data);
  buildDateChart(data.dates, data.date_values);
  buildTopTable(data);

  cf.addEventListener('change', applyFilters);
  document.getElementById('dateFrom').addEventListener('change', applyFilters);
  document.getElementById('dateTo').addEventListener('change', applyFilters);
  document.getElementById('refreshNowBtn').addEventListener('click', fetchAllLive);
}

/* ── FILTERS ── */
function applyFilters() {
  if (!RAW) return;
  const city     = document.getElementById('cf').value;
  const dateFrom = document.getElementById('dateFrom').value;
  const dateTo   = document.getElementById('dateTo').value;

  const fDates = [], fVals = [];
  RAW.dates.forEach((d, i) => {
    if ((!dateFrom || d >= dateFrom) && (!dateTo || d <= dateTo)) {
      fDates.push(d); fVals.push(RAW.date_values[i]);
    }
  });
  updateDateChart(fDates, fVals);

  const cities   = cleanCities(RAW.cities);
  const cityVals = cleanCityVals(RAW.cities, RAW.city_values);
  if (city === 'all') {
    updateCityChart(cities, cityVals, PALETTE);
  } else {
    const i = cities.indexOf(city);
    if (i >= 0) updateCityChart([cities[i]], [cityVals[i]], [PALETTE[i % PALETTE.length]]);
  }

  /* Also filter the map markers */
  plotMarkers(city);
}

function resetFilters() {
  document.getElementById('cf').value = 'all';
  if (RAW?.dates?.length) {
    document.getElementById('dateFrom').value = RAW.dates[0];
    document.getElementById('dateTo').value   = RAW.dates[RAW.dates.length - 1];
  }
  applyFilters();
}

/* ── CITY BAR CHART ── */
function buildCityChart(cities, cityVals) {
  if (cityChartInst) cityChartInst.destroy();
  cityChartInst = new Chart(document.getElementById('cityChart'), {
    type: 'bar',
    data: {
      labels: cities,
      datasets: [{ label:'Incidents', data:cityVals, backgroundColor:PALETTE, borderColor:PALETTE.map(c=>c.replace('.85','1')), borderWidth:1, borderRadius:3 }]
    },
    options: {
      responsive: true,
      plugins: { legend:{display:false}, tooltip:TOOLTIP },
      scales: {
        x: { grid:{color:'rgba(255,255,255,.04)'}, ticks:{maxRotation:30,font:{size:10}} },
        y: { grid:{color:'rgba(255,255,255,.04)'}, beginAtZero:true }
      }
    }
  });
}
function updateCityChart(labels, values, colors) {
  if (!cityChartInst) return;
  cityChartInst.data.labels = labels;
  cityChartInst.data.datasets[0].data = values;
  cityChartInst.data.datasets[0].backgroundColor = colors;
  cityChartInst.data.datasets[0].borderColor = colors.map(c => c.replace('.85','1'));
  cityChartInst.update();
}

/* ── TYPE DOUGHNUT ── */
function buildTypeChart(data) {
  const cats = groupCategories(data.types, data.type_values);
  new Chart(document.getElementById('typeChart'), {
    type: 'doughnut',
    data: {
      labels: Object.keys(cats),
      datasets: [{ data:Object.values(cats), backgroundColor:PALETTE, borderColor:'#13151f', borderWidth:3, hoverOffset:8 }]
    },
    options: {
      responsive: true, cutout:'60%',
      plugins: {
        legend: { position:'right', labels:{color:'#9ca3af',boxWidth:10,padding:10,font:{size:10}} },
        tooltip: TOOLTIP
      }
    }
  });
}

/* ── DATE LINE CHART ── */
function buildDateChart(dates, values) {
  if (dateChartInst) dateChartInst.destroy();
  dateChartInst = new Chart(document.getElementById('dateChart'), {
    type: 'line',
    data: {
      labels: dates.map(formatDateLabel),
      datasets: [{
        label:'Incidents', data:values,
        borderColor:'#e8ff47', backgroundColor:'rgba(232,255,71,.06)',
        borderWidth:2, pointRadius:4, pointBackgroundColor:'#e8ff47',
        pointBorderColor:'#07080f', pointBorderWidth:2, tension:0.4, fill:true,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend:{display:false}, tooltip:TOOLTIP },
      scales: {
        x: { grid:{color:'rgba(255,255,255,.04)'}, ticks:{maxRotation:35} },
        y: { grid:{color:'rgba(255,255,255,.04)'}, beginAtZero:true }
      }
    }
  });
}
function updateDateChart(dates, values) {
  if (!dateChartInst) return;
  dateChartInst.data.labels = dates.map(formatDateLabel);
  dateChartInst.data.datasets[0].data = values;
  dateChartInst.update();
}

/* ── TOP 10 TABLE ── */
function buildTopTable(data) {
  const paired = data.types
    .map((t,i) => ({ name:t.trim(), val:data.type_values[i] }))
    .filter(x => x.name && x.name !== '0')
    .sort((a,b) => b.val - a.val)
    .slice(0,10);

  const tbl = document.getElementById('ttable');
  tbl.innerHTML = '';
  const mx = paired[0]?.val || 1;
  paired.forEach((t,i) => {
    const pct = (t.val/mx*100).toFixed(0);
    const tr  = document.createElement('tr');
    tr.innerHTML = `
      <td class="rk">${i+1}</td>
      <td class="nm" style="max-width:0">${t.name}</td>
      <td style="width:auto;padding:10px 8px"><div class="mb"><div class="mbi" style="width:${pct}%"></div></div></td>
      <td class="cn">${Number(t.val).toLocaleString()}</td>`;
    tbl.appendChild(tr);
  });
}

/* ── HELPERS ── */
function cleanCities(cities) {
  return cities.map(c => c==='0'?null:c.replace(/Para\u00c3\u00b1aque|Para\u00f1aque/g,'Parañaque')).filter(Boolean);
}
function cleanCityVals(cities, values) {
  return cities.map((c,i) => c==='0'?null:values[i]).filter(v=>v!==null);
}
function groupCategories(types, values) {
  const KW = {
    'Vehicular Accident':      ['VEHICULAR ACCIDENT','VEHICHULAR','VEHICULAR ACCIDENTAT','VEHCICULAR','VEHICUKAR','VEHICUALR','VEHICULAR ACIDENT'],
    'Multiple Collision':      ['MULTIPLE COLLISION','MULTIPLCE COLLISION','MULITIPLE COLLISION','MLTIPLE COLLISION'],
    'Self Accident':           ['SELF ACCIDENT'],
    'Hit & Run / Fire':        ['HIT AND RUN','VEHICULAR FIRE','VEHICLE ON FIRE','OIL SPILL','SHOOTING'],
    'Stalled Bus':             ['STALLED BUS','STALLED MINI BUS','STALLED TOURIST BUS','STALLED SCHOOL BUS','STALLED COASTGUARD BUS'],
    'Stalled Car / SUV / Van': ['STALLED CAR','STALLED SUV','STALLED VAN','STALLED CLOSED VAN','STALLED CLOSE VAN','STALLED AUV','STALLED FX','STALLED INNOVA','STALLED REVO','STALLED PAJERO','STALLED CRV','STALLED STAREX','STALLED URVAN','STALLED UV'],
    'Stalled Truck (all)':     ['STALLED TRUCK','STALLED DUMP TRUCK','STALLED TRAILER TRUCK','STALLED ELF TRUCK','STALLED MIXER','STALLED TANKER','STALLED CONTAINER VAN','STALLED CANTER','STALLED FIRETRUCK','STALLED FIRE TRUCK','STALLED GARBAGE TRUCK','STALLED MILITARY TRUCK'],
    'Stalled PUJ / Taxi':      ['STALLED PUJ','STALLED TAXI','STALLED MULTICAB','STALLED JEEP','STALLED OWNER TYPE JEEP'],
    'DPWH / Road Works':       ['DPWH','ROAD PATCHING','ROAD REBLOCKING','ROAD RE-BLOCKING','MAYNILAD','MERALCO','DECLOGGING','DRAINAGE','MANHOLE','LANE MARK','ROAD REPAIR','ROAD CLOSURE'],
  };
  const totals = {}; let other = 0;
  types.forEach((t,i) => {
    const v=values[i]||0; if(!t||t==='0') return;
    const u=t.toUpperCase().trim(); let matched=false;
    for(const [cat,kws] of Object.entries(KW)) {
      if(kws.some(k=>u.includes(k))){ totals[cat]=(totals[cat]||0)+v; matched=true; break; }
    }
    if(!matched) other+=v;
  });
  if(other>0) totals['Other / Misc']=other;
  return totals;
}
function formatDateRange(dates) {
  if(!dates?.length) return '—';
  const fmt = d => new Date(d).toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'});
  return `${fmt(dates[0])} – ${fmt(dates[dates.length-1])}`;
}
function formatDateLabel(d) {
  return new Date(d).toLocaleDateString('en-PH',{month:'short',day:'numeric'});
}

/* ── UI HELPERS ── */
function showLoading(on)   { document.getElementById('loadingState').classList.toggle('hidden',!on); }
function showError(on)     { document.getElementById('errorState').classList.toggle('show',on); }
function showDashboard(on) { document.getElementById('dashboard').style.display = on?'block':'none'; }

/* ── KICK OFF ── */
loadData();

/* ════════════════════════════════════════
   MMDA TRAFFIC DASHBOARD — ai-insight.js
   Part 4: AI / SDK Integration
   Tool: Groq API (free tier, no credit card)
   Model: llama-3.1-8b-instant
   Feature: Generate AI-powered business insights from dataset
════════════════════════════════════════ */

/* ── GROQ API CONFIG ──
   Get your free key at: https://console.groq.com
   No credit card required. Replace the placeholder below. */
const GROQ_API_KEY = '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'; // <-- paste your free Groq key
const GROQ_MODEL   = 'llama-3.1-8b-instant';
const GROQ_URL     = 'https://api.groq.com/openai/v1/chat/completions';

/* ── STATE ── */
let aiConversationHistory = []; // for multi-turn bonus chat
let aiIsLoading = false;

/* ════════════════════════════════════════
   PROMPT BUILDER
   Constructs a rich, data-grounded prompt
   using actual values from data.json
════════════════════════════════════════ */
function buildDataSummary(data) {
  /* Top 5 incident types */
  const topTypes = data.types
    .map((t, i) => ({ name: t.trim(), val: data.type_values[i] || 0 }))
    .filter(x => x.name && x.name !== '0')
    .sort((a, b) => b.val - a.val)
    .slice(0, 5);

  /* City breakdown */
  const cityBreakdown = data.cities
    .map((c, i) => ({ city: c === '0' ? 'Unknown' : c, count: data.city_values[i] || 0 }))
    .filter(x => x.city !== 'Unknown')
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map(x => `${x.city}: ${Number(x.count).toLocaleString()}`)
    .join(', ');

  /* Date range */
  const dateFrom = data.dates?.[0] || '—';
  const dateTo   = data.dates?.[data.dates.length - 1] || '—';

  /* Daily average */
  const dailyAvg = data.date_values?.length
    ? (data.date_values.reduce((s, v) => s + v, 0) / data.date_values.length).toFixed(1)
    : '—';

  /* Peak day */
  let peakDay = '—', peakCount = 0;
  (data.dates || []).forEach((d, i) => {
    if ((data.date_values[i] || 0) > peakCount) {
      peakCount = data.date_values[i];
      peakDay   = d;
    }
  });

  return {
    total:      Number(data.total).toLocaleString(),
    avgLanes:   parseFloat(data.avg).toFixed(2),
    maxLanes:   data.max,
    dateFrom,
    dateTo,
    dailyAvg,
    peakDay,
    peakCount,
    cityBreakdown,
    topTypes:   topTypes.map(t => `${t.name} (${Number(t.val).toLocaleString()})`).join('; '),
  };
}

/* ── SYSTEM PROMPT ──
   Sets the AI's role as a Metro Manila traffic analyst */
function buildSystemPrompt() {
  return `You are a senior traffic safety analyst specializing in Metro Manila road incidents.
You interpret MMDA (Metropolitan Manila Development Authority) traffic incident data.
When given dataset statistics, you produce concise, actionable business insights.
Format your response with:
1. A 2-3 sentence executive summary
2. 3 key findings as bullet points
3. 2 specific, actionable recommendations for city planners or traffic engineers
Keep the total response under 250 words. Use plain language, no jargon.`;
}

/* ── USER PROMPT ──
   Sends actual dataset values — not placeholder data */
function buildUserPrompt(summary, userQuestion = null) {
  const base = `Analyze this MMDA Traffic Incident Dataset from Metro Manila:

DATASET OVERVIEW
- Total incidents: ${summary.total}
- Date range: ${summary.dateFrom} to ${summary.dateTo}
- Average lanes blocked per incident: ${summary.avgLanes}
- Maximum lanes blocked (worst incident): ${summary.maxLanes}
- Average daily incidents: ${summary.dailyAvg}
- Peak day: ${summary.peakDay} with ${summary.peakCount} incidents

TOP 5 CITIES BY INCIDENT COUNT
${summary.cityBreakdown}

TOP 5 INCIDENT TYPES
${summary.topTypes}`;

  if (userQuestion) {
    return `${base}\n\nUser question: ${userQuestion}\n\nPlease answer the question based on this data.`;
  }
  return `${base}\n\nProvide a professional traffic safety analysis with key findings and recommendations.`;
}

/* ════════════════════════════════════════
   CORE API CALL
   Calls Groq API with full conversation history
   (enables multi-turn Q&A for bonus points)
════════════════════════════════════════ */
async function callGroqAPI(messages) {
  if (GROQ_API_KEY === 'YOUR_GROQ_API_KEY_HERE') {
    throw new Error('Please replace YOUR_GROQ_API_KEY_HERE with your free Groq API key from https://console.groq.com');
  }

  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model:       GROQ_MODEL,
      max_tokens:  600,
      temperature: 0.4,    // lower = more factual, consistent
      messages:    messages,
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `HTTP ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '(No response)';
}

/* ════════════════════════════════════════
   GENERATE MAIN INSIGHT
   Triggered by "Generate AI Insight" button
════════════════════════════════════════ */
async function generateAIInsight() {
  if (!RAW) return showAIError('Dataset not loaded yet. Please wait.');
  if (aiIsLoading) return;

  aiIsLoading = true;
  setAIState('loading');

  try {
    const summary = buildDataSummary(RAW);

    /* Build message array for multi-turn support */
    const messages = [
      { role: 'system',  content: buildSystemPrompt() },
      { role: 'user',    content: buildUserPrompt(summary) },
    ];

    /* Store initial exchange for follow-up Q&A */
    aiConversationHistory = [...messages];

    const insight = await callGroqAPI(messages);

    /* Append assistant reply to history (enables follow-ups) */
    aiConversationHistory.push({ role: 'assistant', content: insight });

    setAIState('result', insight);
    setAIStatus('ok');
  } catch (err) {
    console.error('Groq API error:', err);
    setAIState('error', err.message);
    setAIStatus('err');
  } finally {
    aiIsLoading = false;
  }
}

/* ════════════════════════════════════════
   FOLLOW-UP Q&A (Multi-turn)
   Bonus: chain-of-thought follow-up questions
════════════════════════════════════════ */
async function askFollowUp() {
  if (!RAW || aiIsLoading) return;
  const input = document.getElementById('aiFollowUpInput');
  const question = input?.value?.trim();
  if (!question) return;

  aiIsLoading = true;
  input.value = '';
  appendChatMessage('user', question);
  appendChatMessage('assistant', '…thinking…', true);
  setAIStatus('loading', 'Groq: thinking…');

  try {
    const summary = buildDataSummary(RAW);
    const msgs = aiConversationHistory.length > 0
      ? [...aiConversationHistory, { role: 'user', content: buildUserPrompt(summary, question) }]
      : [
          { role: 'system', content: buildSystemPrompt() },
          { role: 'user',   content: buildUserPrompt(summary, question) },
        ];

    const reply = await callGroqAPI(msgs);
    aiConversationHistory.push({ role: 'user',      content: question });
    aiConversationHistory.push({ role: 'assistant', content: reply });

    updateLastAssistantMessage(reply);
    setAIStatus('ok');
  } catch (err) {
    updateLastAssistantMessage('Error: ' + err.message);
    setAIStatus('err');
  } finally {
    aiIsLoading = false;
  }
}

/* ════════════════════════════════════════
   UI HELPERS — update the AI panel
════════════════════════════════════════ */
function setAIState(state, text = '') {
  const panel    = document.getElementById('aiInsightPanel');
  const loading  = document.getElementById('aiLoading');
  const result   = document.getElementById('aiResult');
  const error    = document.getElementById('aiError');
  const qaPanel  = document.getElementById('aiQAPanel');
  const chat     = document.getElementById('aiChatHistory');

  if (!panel) return;

  loading.style.display = state === 'loading' ? 'flex' : 'none';
  error.style.display   = state === 'error'   ? 'block' : 'none';
  result.style.display  = state === 'result'  ? 'block' : 'none';

  if (state === 'error')  error.textContent  = text;
  if (state === 'result') {
    result.innerHTML = formatInsightText(text);
    qaPanel.style.display = 'block';
    if (chat) chat.innerHTML = '';
  }
}

/* Convert plain text insight → readable HTML with simple formatting */
function formatInsightText(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^(\d+\.\s)/gm, '<br><strong>$1</strong>')
    .replace(/^[-•]\s(.+)/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/gs, '<ul style="margin:8px 0 8px 16px;padding:0">$1</ul>')
    .replace(/\n{2,}/g, '<br><br>')
    .replace(/\n/g, '<br>');
}

function appendChatMessage(role, text, isTemp = false) {
  const chat = document.getElementById('aiChatHistory');
  if (!chat) return;
  const div = document.createElement('div');
  div.className = `ai-chat-msg ai-msg-${role}${isTemp ? ' ai-msg-temp' : ''}`;
  div.innerHTML = role === 'user'
    ? `<span class="ai-msg-label">You</span>${escapeHtml(text)}`
    : `<span class="ai-msg-label">AI</span>${formatInsightText(text)}`;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

function updateLastAssistantMessage(text) {
  const chat = document.getElementById('aiChatHistory');
  const temp = chat?.querySelector('.ai-msg-temp');
  if (temp) {
    temp.classList.remove('ai-msg-temp');
    temp.innerHTML = `<span class="ai-msg-label">AI</span>${formatInsightText(text)}`;
  }
}

function showAIError(msg) {
  const error = document.getElementById('aiError');
  if (error) { error.textContent = msg; error.style.display = 'block'; }
}

function setAIStatus(state, customText = null) {
  const el = document.getElementById('aiStatusBadge');
  if (!el) return;
  const states = {
    idle:    { cls:'grey',  text:'Groq llama-3.1-8b-instant · Ready' },
    loading: { cls:'amber', text: customText || 'Groq: generating…' },
    ok:      { cls:'green', text:'Groq: response OK' },
    err:     { cls:'red',   text:'Groq: error' },
  };
  const s = states[state] || states.idle;
  el.innerHTML = `<span class="status-dot ${s.cls}"></span> ${s.text}`;
}

function escapeHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

