const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

let selectedId = null;

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
})[character]);

const api = async (url, options = {}) => {
    const response = await fetch(url, {
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        },
        ...options
    });

    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
        const validationMessage = Object.values(body.errors || {}).flat().join(' ');
        throw new Error(body.message || validationMessage || 'No fue posible completar la operación.');
    }

    return body;
};

const money = value => value == null
    ? '—'
    : new Intl.NumberFormat('es-DO', {
        style: 'currency',
        currency: 'DOP',
        maximumFractionDigits: 0
    }).format(value);

const date = value => new Date(`${value}T12:00:00`).toLocaleDateString('es-DO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
});

function toast(message) {
    const element = $('#toast');
    element.textContent = message;
    element.classList.add('show');
    setTimeout(() => element.classList.remove('show'), 3000);
}

function showView(id) {
    $$('.view').forEach(view => view.classList.toggle('active', view.id === id));
    $$('.nav button').forEach(button =>
        button.classList.toggle('active', button.dataset.view === id));
}

$$('[data-view]').forEach(button =>
    button.addEventListener('click', () => showView(button.dataset.view)));
$$('[data-go]').forEach(button =>
    button.addEventListener('click', () => showView(button.dataset.go)));
$$('[data-open]').forEach(button =>
    button.addEventListener('click', () => $(`#${button.dataset.open}`).classList.add('open')));
$$('[data-close]').forEach(button =>
    button.addEventListener('click', () => button.closest('.modal').classList.remove('open')));

function vehicleCard(vehicle) {
    return `
        <article class="vehicle-card" data-id="${vehicle.id}">
            <div>
                <div class="plate">${escapeHtml(vehicle.plate)}</div>
                <strong>${vehicle.year} ${escapeHtml(vehicle.make)} ${escapeHtml(vehicle.model)}</strong>
                <div class="muted">${escapeHtml(vehicle.vin)} · ${vehicle.mileage.toLocaleString()} km</div>
            </div>
            <div>
                <span class="badge ${vehicle.verified ? '' : 'warn'}">
                    ${vehicle.verified ? 'Verificado' : 'Pendiente'}
                </span>
                <div class="muted" style="margin-top:8px;text-align:right">
                    ${vehicle.events.length} eventos
                </div>
            </div>
        </article>`;
}

function wireVehicleCards() {
    $$('.vehicle-card').forEach(card =>
        card.addEventListener('click', () => loadDetail(card.dataset.id)));
}

async function loadDashboard() {
    const [dashboard, vehicles] = await Promise.all([
        api('/api/dashboard'),
        api('/api/vehicles')
    ]);

    const metrics = [
        ['Vehículos', dashboard.vehicles],
        ['Expedientes verificados', dashboard.verified],
        ['Incidentes / reclamos', dashboard.incidents],
        ['Registros históricos', dashboard.records]
    ];

    $('#metrics').innerHTML = metrics
        .map(([label, value]) => `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`)
        .join('');

    $('#recentVehicles').innerHTML = vehicles.slice(0, 4).map(vehicleCard).join('');
    wireVehicleCards();

    $('#recentEvents').innerHTML = dashboard.recent.length
        ? dashboard.recent.map(event => `
            <div class="timeline-item">
                <strong>${escapeHtml(event.title)}</strong>
                <div class="muted">${escapeHtml(event.vehicle)}</div>
                <small>${date(event.date)} · ${escapeHtml(event.provider)}</small>
            </div>`).join('')
        : '<div class="empty">Sin actividad.</div>';
}

async function search() {
    const query = encodeURIComponent($('#searchInput').value);
    const vehicles = await api(`/api/vehicles?query=${query}`);

    $('#vehicleResults').innerHTML = vehicles.length
        ? vehicles.map(vehicleCard).join('')
        : '<div class="empty">No encontramos coincidencias.</div>';

    wireVehicleCards();
}

async function loadDetail(id) {
    selectedId = id;
    const vehicle = await api(`/api/vehicles/${id}`);

    $('#detailTitle').textContent = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
    $('#addEventBtn').disabled = false;
    $('#detailContent').className = '';

    const timeline = [...vehicle.events]
        .sort((left, right) => right.date.localeCompare(left.date))
        .map(event => `
            <div class="timeline-item">
                <div style="display:flex;justify-content:space-between;gap:10px">
                    <strong>${escapeHtml(event.title)}</strong>
                    <span class="badge ${event.verified ? '' : 'warn'}">${escapeHtml(event.type)}</span>
                </div>
                <p>${escapeHtml(event.description)}</p>
                <div class="muted">
                    ${date(event.date)} · ${escapeHtml(event.provider)} ·
                    ${event.mileage.toLocaleString()} km · ${money(event.cost)}
                </div>
            </div>`)
        .join('');

    $('#detailContent').innerHTML = `
        <div class="detail-hero">
            <div>
                <div class="plate">${escapeHtml(vehicle.plate)}</div>
                <h2>${escapeHtml(vehicle.vin)}</h2>
                <div class="muted">
                    ${escapeHtml(vehicle.ownerName)} · ${escapeHtml(vehicle.color)} · ${vehicle.mileage.toLocaleString()} km
                </div>
            </div>
            <span class="badge ${vehicle.verified ? '' : 'warn'}">
                ${vehicle.verified ? 'Expediente verificado' : 'Validación pendiente'}
            </span>
        </div>
        <div class="panel">
            <div class="panel-head">
                <h2>Línea de tiempo</h2>
                <span class="muted">${vehicle.events.length} registros</span>
            </div>
            <div class="timeline">${timeline}</div>
        </div>`;

    showView('detail');
}

$('#searchBtn').addEventListener('click', search);
$('#searchInput').addEventListener('keydown', event => {
    if (event.key === 'Enter') search();
});
$('#addEventBtn').addEventListener('click', () => $('#eventModal').classList.add('open'));

$('#vehicleForm').addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(event.target);
    const body = Object.fromEntries(form);
    body.year = Number(body.year);
    body.mileage = Number(body.mileage);

    try {
        await api('/api/vehicles', { method: 'POST', body: JSON.stringify(body) });
        event.target.reset();
        $('#vehicleModal').classList.remove('open');
        toast('Vehículo registrado correctamente.');
        await loadDashboard();
        await search();
    } catch (error) {
        toast(error.message);
    }
});

$('#eventForm').addEventListener('submit', async event => {
    event.preventDefault();
    const form = new FormData(event.target);
    const body = Object.fromEntries(form);
    body.mileage = Number(body.mileage);
    body.cost = body.cost ? Number(body.cost) : null;
    body.verified = form.has('verified');

    try {
        await api(`/api/vehicles/${selectedId}/events`, {
            method: 'POST',
            body: JSON.stringify(body)
        });
        event.target.reset();
        $('#eventModal').classList.remove('open');
        toast('Evento agregado al historial.');
        await loadDetail(selectedId);
        await loadDashboard();
    } catch (error) {
        toast(error.message);
    }
});

loadDashboard();
search();
