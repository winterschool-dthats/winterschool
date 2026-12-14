(function () {
  'use strict';

  const app = document.getElementById('stuttgart-places-app');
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

  function render(data) {
    const cards = (data.places || []).map((place) => {
      const imageUrl = safeHttpUrl(place.image);
      const image = imageUrl
        ? `<img class="stuttgart-place-image" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(place.name)}, Stuttgart" loading="lazy">`
        : `<div class="stuttgart-place-image stuttgart-place-image-placeholder" role="img" aria-label="Photograph of ${escapeHtml(place.name)} coming soon"><i class="fas fa-landmark" aria-hidden="true"></i><span>Photograph coming soon</span></div>`;
      const website = safeHttpUrl(place.website);
      return `<div class="col-12 col-md-6">
        <article class="stuttgart-place-card h-100">
          <div class="stuttgart-place-image-frame">${image}</div>
          <div class="stuttgart-place-card-body">
            <h3 class="stuttgart-place-name">${escapeHtml(place.name)}</h3>
            <p class="stuttgart-place-description">${escapeHtml(place.description)}</p>
            ${website ? `<a class="stuttgart-place-link mt-auto" href="${escapeHtml(website)}" target="_blank" rel="noopener noreferrer">Official website <i class="fas fa-external-link-alt ms-1" aria-hidden="true"></i></a>` : ''}
          </div>
        </article>
      </div>`;
    }).join('');

    app.innerHTML = `<h2 class="section-heading text-center mb-3">${escapeHtml(data.title || 'Explore Stuttgart')}</h2>
      <p class="section-intro single-col-max mx-auto text-center mb-4">${escapeHtml(data.description || '')}</p>
      <div class="row g-4">${cards}</div>
      <p class="stuttgart-places-note text-center mb-0">${escapeHtml(data.note || '')}</p>`;

    app.querySelectorAll('.stuttgart-place-image-frame img').forEach((image) => {
      image.addEventListener('error', () => {
        const placeholder = document.createElement('div');
        placeholder.className = 'stuttgart-place-image stuttgart-place-image-placeholder';
        placeholder.setAttribute('role', 'img');
        placeholder.setAttribute('aria-label', `Photograph of ${image.alt} unavailable`);
        placeholder.innerHTML = '<i class="fas fa-landmark" aria-hidden="true"></i><span>Photograph coming soon</span>';
        image.replaceWith(placeholder);
      }, { once: true });
    });
  }

  fetch('assets/data/stuttgart-places.json')
    .then((response) => {
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      return response.json();
    })
    .then(render)
    .catch((error) => {
      console.error('Unable to load Stuttgart places:', error);
      app.innerHTML = '<p class="stuttgart-places-error" role="alert">Explore Stuttgart recommendations could not be loaded. Please try again later.</p>';
    });
})();
