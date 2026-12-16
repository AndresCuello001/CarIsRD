const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const verificationLabel = marked => marked ? 'Marcado como verificado' : 'Sin verificar';

let selectedId = null;
let lastFocusedElement = null;
let toastTimer = null;
let latestSearch = 0;
let latestDetail = 0;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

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
        const error = new Error(body.message || validationMessage || 'No fue posible completar la operación.');
        error.details = body.errors || null;
        throw error;
    }

    return body;
};

const money = value => value == null
    ? 'No registrado'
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

const eventTypeLabel = type => ({
    Registration: 'Registro',
    Maintenance: 'Mantenimiento',
    Inspection: 'Inspección',
    Insurance: 'Seguro',
    Claim: 'Reclamación',
    Incident: 'Incidente',
    Ownership: 'Cambio de propietario'
})[type] || type;

function toast(message) {
    const element = $('#toast');
    window.clearTimeout(toastTimer);
    element.textContent = message;
    element.hidden = false;
    element.classList.add('show');
    toastTimer = window.setTimeout(() => {
        element.classList.remove('show');
        element.hidden = true;
    }, 3600);
}

function showView(id) {
    $$('.view').forEach(view => {
        const isActive = view.id === id;
        view.hidden = !isActive;
        view.classList.toggle('active', isActive);
    });

    $$('.nav-item').forEach(button => {
        const isActive = button.dataset.view === id;
        button.classList.toggle('active', isActive);
        if (isActive) button.setAttribute('aria-current', 'page');
        else button.removeAttribute('aria-current');
    });

    $('#main-content').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
}

function openModal(id, trigger) {
    const modal = $(`#${id}`);
    if (!modal) return;

    lastFocusedElement = trigger || document.activeElement;
    modal.hidden = false;
    modal.classList.add('open');
    $('.app-shell').inert = true;
    document.body.style.overflow = 'hidden';
    clearFormError(modal.querySelector('form'));
    modal.querySelector('input, select, textarea')?.focus();
}

function closeModal(modal) {
    if (modal.querySelector('form[aria-busy="true"]')) return;
    modal.classList.remove('open');
    modal.hidden = true;
    $('.app-shell').inert = false;
    document.body.style.overflow = '';
    lastFocusedElement?.focus();
}

function trapModalFocus(event, modal) {
    const focusable = [...modal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')];
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (!focusable.includes(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
}

$$('[data-view]').forEach(button =>
    button.addEventListener('click', () => showView(button.dataset.view)));

$$('[data-go]').forEach(button =>
    button.addEventListener('click', () => showView(button.dataset.go)));

$$('[data-open]').forEach(button =>
    button.addEventListener('click', () => openModal(button.dataset.open, button)));

$$('[data-close]').forEach(button =>
    button.addEventListener('click', () => closeModal(button.closest('.modal'))));

$$('.modal').forEach(modal => {
    modal.addEventListener('click', event => {
        if (event.target === modal) closeModal(modal);
    });

    modal.addEventListener('keydown', event => {
        if (event.key === 'Escape') closeModal(modal);
        if (event.key === 'Tab') trapModalFocus(event, modal);
    });
});

function loadingMarkup(count = 3) {
    return Array.from({ length: count }, () => '<div class="skeleton" aria-hidden="true"></div>').join('');
}

function emptyMarkup(title, message) {
    return `<div class="empty-state"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(message)}</p></div>`;
}

function vehicleCard(vehicle) {
    const status = verificationLabel(vehicle.verified);
    return `
        <article class="vehicle-card" data-id="${escapeHtml(vehicle.id)}" role="button" tabindex="0"
            aria-label="Abrir expediente de ${escapeHtml(vehicle.year)} ${escapeHtml(vehicle.make)} ${escapeHtml(vehicle.model)}, placa ${escapeHtml(vehicle.plate)}. ${status}">
            <div class="vehicle-main">
                <span class="plate">${escapeHtml(vehicle.plate)}</span>
                <span class="vehicle-name">${escapeHtml(vehicle.year)} ${escapeHtml(vehicle.make)} ${escapeHtml(vehicle.model)}</span>
                <span class="vehicle-meta od-truncate">${escapeHtml(vehicle.vin)} · ${vehicle.mileage.toLocaleString('es-DO')} km</span>
            </div>
            <div class="vehicle-side">
                <span class="badge ${vehicle.verified ? '' : 'warn'}">${status}</span>
                <span class="vehicle-events">${vehicle.events.length} ${vehicle.events.length === 1 ? 'evento' : 'eventos'}</span>
            </div>
        </article>`;
}

function wireVehicleCards(container) {
    container.querySelectorAll('.vehicle-card').forEach(card => {
        const open = () => loadDetail(card.dataset.id);
        card.addEventListener('click', open);
        card.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                open();
            }
        });
    });
}

async function loadDashboard() {
    const metricsElement = $('#metrics');
    const vehiclesElement = $('#recentVehicles');
    const eventsElement = $('#recentEvents');
    metricsElement.setAttribute('aria-busy', 'true');
    vehiclesElement.setAttribute('aria-busy', 'true');
    eventsElement.setAttribute('aria-busy', 'true');
    metricsElement.innerHTML = loadingMarkup(4);
    vehiclesElement.innerHTML = loadingMarkup(2);
    eventsElement.innerHTML = loadingMarkup(2);

    try {
        const [dashboard, vehicles] = await Promise.all([
            api('/api/dashboard'),
            api('/api/vehicles')
        ]);

        const metrics = [
            ['Vehículos', dashboard.vehicles, 'Expedientes registrados'],
            ['Marcados como verificados', dashboard.verified, 'Expedientes'],
            ['Incidentes y reclamos', dashboard.incidents, 'Señales para revisar'],
            ['Registros históricos', dashboard.records, 'Eventos documentados']
        ];

        metricsElement.innerHTML = metrics.map(([label, value, context]) => `
            <div class="metric od-stat">
                <span class="metric-status" aria-hidden="true"></span>
                <span class="metric-label">${label}</span>
                <strong class="metric-value">${value}</strong>
                <span class="metric-context">${context}</span>
            </div>`).join('');

        vehiclesElement.innerHTML = vehicles.length
            ? vehicles.slice(0, 4).map(vehicleCard).join('')
            : emptyMarkup('Sin vehículos registrados', 'Registra el primer vehículo para crear su expediente.');
        wireVehicleCards(vehiclesElement);

        eventsElement.innerHTML = dashboard.recent.length
            ? dashboard.recent.map(event => `
                <article class="timeline-item">
                    <span class="timeline-title">${escapeHtml(event.title)}</span>
                    <span class="timeline-vehicle">${escapeHtml(event.vehicle)}</span>
                    <span class="timeline-meta">${date(event.date)} · ${escapeHtml(event.provider)}</span>
                </article>`).join('')
            : emptyMarkup('Sin actividad reciente', 'Los nuevos eventos aparecerán aquí.');
    } catch (error) {
        metricsElement.innerHTML = emptyMarkup('No pudimos cargar el resumen', error.message);
        vehiclesElement.innerHTML = emptyMarkup('Vehículos no disponibles', 'Intenta actualizar la página.');
        eventsElement.innerHTML = emptyMarkup('Actividad no disponible', 'Intenta actualizar la página.');
        toast(error.message);
    } finally {
        metricsElement.removeAttribute('aria-busy');
        vehiclesElement.removeAttribute('aria-busy');
        eventsElement.removeAttribute('aria-busy');
    }
}

async function search() {
    const request = ++latestSearch;
    const results = $('#vehicleResults');
    const query = encodeURIComponent($('#searchInput').value.trim());
    results.setAttribute('aria-busy', 'true');
    results.innerHTML = loadingMarkup(3);

    try {
        const vehicles = await api(`/api/vehicles?query=${query}`);
        if (request !== latestSearch) return;
        results.innerHTML = vehicles.length
            ? vehicles.map(vehicleCard).join('')
            : emptyMarkup('No encontramos coincidencias', 'Prueba con otra placa, VIN, marca o modelo.');
        wireVehicleCards(results);
    } catch (error) {
        if (request !== latestSearch) return;
        results.innerHTML = emptyMarkup('No pudimos completar la búsqueda', error.message);
        toast(error.message);
    } finally {
        if (request === latestSearch) results.removeAttribute('aria-busy');
    }
}

async function loadDetail(id) {
    const request = ++latestDetail;
    selectedId = null;
    const detail = $('#detailContent');
    $('#detailTitle').textContent = 'Cargando expediente';
    $('#addEventBtn').disabled = true;
    detail.className = '';
    detail.setAttribute('aria-busy', 'true');
    detail.innerHTML = loadingMarkup(3);
    showView('detail');

    try {
        const vehicle = await api(`/api/vehicles/${id}`);
        if (request !== latestDetail) return;
        selectedId = id;
        $('#detailTitle').textContent = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
        $('#addEventBtn').disabled = false;

        const timeline = [...vehicle.events]
            .sort((left, right) => right.date.localeCompare(left.date))
            .map(event => `
                <article class="timeline-item">
                    <div class="timeline-row">
                        <div class="od-field">
                            <span class="timeline-title">${escapeHtml(event.title)}</span>
                            <span class="timeline-meta">${escapeHtml(eventTypeLabel(event.type))}</span>
                        </div>
                        <span class="badge ${event.verified ? '' : 'warn'}">${verificationLabel(event.verified)}</span>
                    </div>
                    <p class="timeline-description">${escapeHtml(event.description)}</p>
                    <span class="timeline-meta">${date(event.date)} · ${escapeHtml(event.provider)} · ${event.mileage.toLocaleString('es-DO')} km · ${money(event.cost)}</span>
                </article>`).join('');

        detail.innerHTML = `
            <section class="detail-hero" aria-label="Resumen del vehículo">
                <div>
                    <span class="plate">${escapeHtml(vehicle.plate)}</span>
                    <h2>${escapeHtml(vehicle.vin)}</h2>
                    <div class="detail-summary">${escapeHtml(vehicle.ownerName)} · ${escapeHtml(vehicle.color)} · ${vehicle.mileage.toLocaleString('es-DO')} km</div>
                </div>
                <span class="badge ${vehicle.verified ? '' : 'warn'}">${verificationLabel(vehicle.verified)}</span>
            </section>
            <section class="panel" aria-labelledby="timeline-title">
                <div class="panel-head">
                    <div>
                        <span class="section-kicker">Trazabilidad</span>
                        <h2 id="timeline-title">Línea de tiempo</h2>
                    </div>
                    <span class="vehicle-events">${vehicle.events.length} ${vehicle.events.length === 1 ? 'registro' : 'registros'}</span>
                </div>
                <div class="timeline">${timeline || emptyMarkup('Sin eventos', 'Este expediente aún no tiene eventos adicionales.')}</div>
            </section>`;
    } catch (error) {
        if (request !== latestDetail) return;
        $('#detailTitle').textContent = 'Expediente no disponible';
        detail.innerHTML = emptyMarkup('No pudimos abrir el expediente', error.message);
        toast(error.message);
    } finally {
        if (request === latestDetail) detail.removeAttribute('aria-busy');
    }
}

function clearFormError(form) {
    const errorElement = form?.querySelector('.form-alert');
    if (!errorElement) return;
    errorElement.textContent = '';
    errorElement.hidden = true;
}

function showFormError(form, error) {
    const errorElement = form.querySelector('.form-alert');
    const details = Object.values(error.details || {}).flat();
    errorElement.textContent = details.length
        ? `Revisa los datos: ${details.join(' ')}`
        : error.message;
    errorElement.hidden = false;
    errorElement.focus();
}

function setSubmitting(form, isSubmitting, pendingLabel) {
    const submitButton = form.querySelector('button[type="submit"]');
    if (isSubmitting) {
        submitButton.dataset.originalLabel = submitButton.textContent;
        submitButton.textContent = pendingLabel;
    } else {
        submitButton.textContent = submitButton.dataset.originalLabel || submitButton.textContent;
    }
    submitButton.disabled = isSubmitting;
    form.setAttribute('aria-busy', String(isSubmitting));
    form.closest('.modal').querySelectorAll('[data-close]').forEach(button => {
        button.disabled = isSubmitting;
    });
    if (isSubmitting) form.closest('.modal-card').focus();
}

$('#searchForm').addEventListener('submit', event => {
    event.preventDefault();
    search();
});

$('#addEventBtn').addEventListener('click', event => openModal('eventModal', event.currentTarget));

$('#vehicleForm').addEventListener('submit', async event => {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (formElement.getAttribute('aria-busy') === 'true') return;
    clearFormError(formElement);
    if (!formElement.checkValidity()) {
        formElement.reportValidity();
        return;
    }

    const form = new FormData(formElement);
    const body = Object.fromEntries(form);
    body.year = Number(body.year);
    body.mileage = Number(body.mileage);
    setSubmitting(formElement, true, 'Guardando…');

    try {
        await api('/api/vehicles', { method: 'POST', body: JSON.stringify(body) });
    } catch (error) {
        showFormError(formElement, error);
        return;
    } finally {
        setSubmitting(formElement, false);
    }

    formElement.reset();
    closeModal($('#vehicleModal'));
    toast('Vehículo registrado correctamente.');
    await Promise.all([loadDashboard(), search()]);
});

$('#eventForm').addEventListener('submit', async event => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const vehicleId = selectedId;
    if (!vehicleId || formElement.getAttribute('aria-busy') === 'true') return;
    clearFormError(formElement);
    if (!formElement.checkValidity()) {
        formElement.reportValidity();
        return;
    }

    const form = new FormData(formElement);
    const body = Object.fromEntries(form);
    body.mileage = Number(body.mileage);
    body.cost = body.cost ? Number(body.cost) : null;
    body.verified = form.has('verified');
    setSubmitting(formElement, true, 'Agregando…');

    try {
        await api(`/api/vehicles/${vehicleId}/events`, {
            method: 'POST',
            body: JSON.stringify(body)
        });
    } catch (error) {
        showFormError(formElement, error);
        return;
    } finally {
        setSubmitting(formElement, false);
    }

    formElement.reset();
    closeModal($('#eventModal'));
    toast('Evento agregado al historial.');
    await Promise.all([loadDetail(vehicleId), loadDashboard()]);
});

const currentYear = new Date().getFullYear();
$('#vehicleYear').max = String(currentYear + 1);
$('#eventDate').max = new Date().toISOString().split('T')[0];

loadDashboard();
search();
