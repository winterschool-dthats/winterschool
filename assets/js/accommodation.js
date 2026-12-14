(function () {
  'use strict';

  const app = document.getElementById('accommodation-app');
  if (!app) return;

  const escapeHtml = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  const safeHttpUrl = (value) => {
    try {
      const url = new URL(value, window.location.href);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    } catch (_) { return ''; }
  };

  const directionsUrl = (address) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

  function hotelCard(hotel, number) {
    const image = safeHttpUrl(hotel.image);
    const photo = image
      ? `<img class="accommodation-photo" src="${escapeHtml(image)}" alt="${escapeHtml(hotel.name)}" loading="lazy">`
      : `<div class="accommodation-photo accommodation-photo-placeholder" role="img" aria-label="Photograph of ${escapeHtml(hotel.name)} coming soon"><i class="fas fa-building" aria-hidden="true"></i><span>Hotel photograph coming soon</span></div>`;
    return `<article class="accommodation-card h-100">
      <div class="accommodation-card-image">${photo}</div>
      <div class="accommodation-card-body">
        <h4 class="accommodation-card-title">${escapeHtml(hotel.name)}</h4>
        <p class="accommodation-address"><i class="fas fa-map-marker-alt" aria-hidden="true"></i><span>${escapeHtml(hotel.address)}</span></p>
        <p class="accommodation-description">${escapeHtml(hotel.description)}</p>
        <div class="accommodation-actions mt-auto">
          ${safeHttpUrl(hotel.website) ? `<a href="${escapeHtml(safeHttpUrl(hotel.website))}" target="_blank" rel="noopener noreferrer">Hotel website <i class="fas fa-external-link-alt ms-1" aria-hidden="true"></i></a>` : ''}
          <a href="${directionsUrl(hotel.address)}" target="_blank" rel="noopener noreferrer">Google Maps directions <i class="fas fa-directions ms-1" aria-hidden="true"></i></a>
        </div>
      </div>
      <span class="accommodation-card-number" aria-hidden="true">${number}</span>
    </article>`;
  }

  function render(data) {
    let number = 0;
    const groups = (data.groups || []).map((group) => {
      const cards = (group.hotels || []).map((hotel) => {
        number += 1;
        hotel.mapNumber = number;
        return `<div class="col-12 col-md-6">${hotelCard(hotel, number)}</div>`;
      }).join('');
      return `<section class="accommodation-group" aria-label="${escapeHtml(group.title)}">
        <h3 class="accommodation-group-title">${escapeHtml(group.title)}</h3>
        <div class="row g-4">${cards}</div>
      </section>`;
    }).join('');

    app.innerHTML = `<header class="accommodation-intro">
        <h2 class="section-heading text-center mb-3">${escapeHtml(data.title || 'Accommodation')}</h2>
        <p class="section-intro single-col-max mx-auto text-center mb-0">${escapeHtml(data.intro || '')}</p>
      </header>
      ${groups}
      <section class="accommodation-map-section" aria-labelledby="accommodation-map-heading">
        <div class="d-flex flex-column flex-sm-row align-items-sm-end justify-content-between gap-2 mb-3">
          <div><h3 id="accommodation-map-heading" class="accommodation-group-title mb-1">Hotels and Winter School venue</h3>
          <p class="accommodation-map-caption mb-0">Select a marker to see a location and address.</p></div>
          <a class="accommodation-map-external" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((data.venue || {}).address || 'Stuttgart, Germany')}" target="_blank" rel="noopener noreferrer">Open map in Google Maps <i class="fas fa-external-link-alt ms-1" aria-hidden="true"></i></a>
        </div>
        <div id="accommodation-map" class="accommodation-map" role="region" aria-label="Interactive map of the Winter School venue and accommodation"></div>
        <ul class="accommodation-map-legend" aria-label="Map marker legend"><li><span class="accommodation-legend-marker accommodation-legend-venue">V</span> Winter School venue</li><li><span class="accommodation-legend-marker accommodation-legend-hotel">H</span> Hotel</li></ul>
      </section>
      <p class="accommodation-booking-note mb-0"><i class="fas fa-info-circle me-2" aria-hidden="true"></i>${escapeHtml(data.bookingNote || '')}</p>`;

    app.querySelectorAll('.accommodation-card-image img').forEach((image) => {
      image.addEventListener('error', () => {
        const placeholder = document.createElement('div');
        placeholder.className = 'accommodation-photo accommodation-photo-placeholder';
        placeholder.setAttribute('role', 'img');
        placeholder.setAttribute('aria-label', `${image.alt} photograph unavailable`);
        placeholder.innerHTML = '<i class="fas fa-building" aria-hidden="true"></i><span>Hotel photograph coming soon</span>';
        image.replaceWith(placeholder);
      }, { once: true });
    });

    initializeMap(data);
  }

  function initializeMap(data) {
    const mapNode = document.getElementById('accommodation-map');
    if (!mapNode || !window.L) {
      if (mapNode) mapNode.innerHTML = '<p class="accommodation-map-error">The interactive map could not be loaded. Use the hotel directions links above.</p>';
      return;
    }
    const points = [];
    const venue = data.venue || {};
    if (venue.coordinates && Number.isFinite(venue.coordinates.lat) && Number.isFinite(venue.coordinates.lng)) {
      points.push({ name: venue.name || 'Winter School venue', address: venue.address || '', coordinates: venue.coordinates, kind: 'venue', label: 'V' });
    }
    (data.groups || []).forEach((group) => (group.hotels || []).forEach((hotel) => {
      if (hotel.coordinates && Number.isFinite(hotel.coordinates.lat) && Number.isFinite(hotel.coordinates.lng)) {
        points.push({ name: hotel.name, address: hotel.address || '', coordinates: hotel.coordinates, kind: 'hotel', label: String(hotel.mapNumber || 'H') });
      }
    }));
    if (!points.length) {
      mapNode.innerHTML = '<p class="accommodation-map-error">Map locations are not available in the accommodation data.</p>';
      return;
    }

    const map = L.map(mapNode, { scrollWheelZoom: false });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map);
    const bounds = [];
    points.forEach((point) => {
      const icon = L.divIcon({
        className: 'accommodation-marker-wrap',
        html: `<span class="accommodation-map-marker accommodation-map-marker-${point.kind}"><span>${escapeHtml(point.label)}</span></span>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });
      const marker = L.marker([point.coordinates.lat, point.coordinates.lng], { icon }).addTo(map);
      marker.bindPopup(`<strong>${escapeHtml(point.name)}</strong>${point.address ? `<br>${escapeHtml(point.address)}` : ''}`);
      bounds.push([point.coordinates.lat, point.coordinates.lng]);
    });
    if (bounds.length > 1) map.fitBounds(bounds, { padding: [28, 28], maxZoom: 14 });
    else map.setView(bounds[0], 14);
  }

  fetch('assets/data/accommodation.json')
    .then((response) => {
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      return response.json();
    })
    .then(render)
    .catch((error) => {
      console.error('Unable to load accommodation data:', error);
      app.innerHTML = '<p class="accommodation-error" role="alert">Accommodation information could not be loaded. Please try again later.</p>';
    });
})();
