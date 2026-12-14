(function () {
  'use strict';

  // Snowfall tuning: adjust these values to change the effect's intensity.
  const SETTINGS = {
    enabled: true,
    desktopParticles: 56,
    mobileParticles: 28,
    mobileBreakpoint: 700,
    minSize: 1,
    maxSize: 2.8,
    minFallSpeed: 14,
    maxFallSpeed: 34,
    minOpacity: 0.3,
    maxOpacity: 0.68,
    maxHorizontalDrift: 7,
    maxWobble: 0.45,
    heroStrength: 1,
    pageStrength: 0.13,
    maxDevicePixelRatio: 2
  };

  const canvas = document.getElementById('snowfall-canvas');
  if (!canvas) return;
  if (!SETTINGS.enabled) {
    canvas.hidden = true;
    return;
  }

  const context = canvas.getContext('2d', { alpha: true });
  if (!context) {
    canvas.hidden = true;
    return;
  }

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.getElementById('hero-block');
  const flakes = [];
  let width = 0;
  let height = 0;
  let animationFrame = 0;
  let previousTime = 0;

  const randomBetween = (min, max) => min + Math.random() * (max - min);

  function makeFlake(randomY) {
    const radius = randomBetween(SETTINGS.minSize, SETTINGS.maxSize);
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -radius,
      radius,
      speed: randomBetween(SETTINGS.minFallSpeed, SETTINGS.maxFallSpeed),
      opacity: randomBetween(SETTINGS.minOpacity, SETTINGS.maxOpacity),
      drift: randomBetween(-SETTINGS.maxHorizontalDrift, SETTINGS.maxHorizontalDrift),
      wobble: randomBetween(-SETTINGS.maxWobble, SETTINGS.maxWobble),
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: randomBetween(0.45, 1.15)
    };
  }

  function resize() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, SETTINGS.maxDevicePixelRatio);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const count = width <= SETTINGS.mobileBreakpoint
      ? SETTINGS.mobileParticles
      : SETTINGS.desktopParticles;
    flakes.length = 0;
    for (let i = 0; i < count; i += 1) flakes.push(makeFlake(true));
  }

  function draw(timestamp) {
    if (document.hidden || motionPreference.matches) {
      animationFrame = 0;
      return;
    }

    const delta = previousTime ? Math.min((timestamp - previousTime) / 1000, 0.05) : 0;
    previousTime = timestamp;
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#fff';

    const heroBounds = hero ? hero.getBoundingClientRect() : null;
    for (let i = 0; i < flakes.length; i += 1) {
      const flake = flakes[i];
      flake.phase += flake.phaseSpeed * delta;
      flake.x += (flake.drift + Math.sin(flake.phase) * flake.wobble * 18) * delta;
      flake.y += flake.speed * delta;

      if (flake.y - flake.radius > height) {
        flake.y = -flake.radius;
        flake.x = Math.random() * width;
      }
      if (flake.x < -flake.radius) flake.x = width + flake.radius;
      else if (flake.x > width + flake.radius) flake.x = -flake.radius;

      const overHero = heroBounds && flake.y >= heroBounds.top && flake.y <= heroBounds.bottom;
      context.globalAlpha = flake.opacity * (overHero ? SETTINGS.heroStrength : SETTINGS.pageStrength);
      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fill();
    }

    context.globalAlpha = 1;
    animationFrame = window.requestAnimationFrame(draw);
  }

  function start() {
    if (animationFrame || document.hidden || motionPreference.matches) return;
    canvas.hidden = false;
    previousTime = 0;
    animationFrame = window.requestAnimationFrame(draw);
  }

  function stop() {
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    previousTime = 0;
    context.clearRect(0, 0, width, height);
    canvas.hidden = true;
  }

  function updateMotionPreference() {
    if (motionPreference.matches) stop();
    else start();
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });
  if (motionPreference.addEventListener) motionPreference.addEventListener('change', updateMotionPreference);
  else motionPreference.addListener(updateMotionPreference);

  updateMotionPreference();
})();
