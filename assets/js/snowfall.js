(function () {
  'use strict';

  // Snowfall tuning: counts, dimensions, motion, and visibility are in CSS pixels.
  const SETTINGS = {
    enabled: true,
    desktopParticles: 105,
    tabletParticles: 75,
    mobileParticles: 45,
    tabletBreakpoint: 1024,
    mobileBreakpoint: 640,
    minSize: 3,
    maxSize: 10,
    minFallSpeed: 18,
    maxFallSpeed: 52,
    minOpacity: 0.5,
    maxOpacity: 0.82,
    maxHorizontalDrift: 11,
    maxWobble: 0.4,
    maxRotationSpeed: 0.32,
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
  const flakes = [];
  let width = 0;
  let height = 0;
  let animationFrame = 0;
  let previousTime = 0;

  const randomBetween = (min, max) => min + Math.random() * (max - min);

  function makeFlake(randomY) {
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -SETTINGS.maxSize,
      size: randomBetween(SETTINGS.minSize, SETTINGS.maxSize),
      speed: randomBetween(SETTINGS.minFallSpeed, SETTINGS.maxFallSpeed),
      opacity: randomBetween(SETTINGS.minOpacity, SETTINGS.maxOpacity),
      color: Math.random() < 0.72 ? '#ffffff' : '#e5f4ff',
      drift: randomBetween(-SETTINGS.maxHorizontalDrift, SETTINGS.maxHorizontalDrift),
      wobble: randomBetween(-SETTINGS.maxWobble, SETTINGS.maxWobble),
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: randomBetween(0.45, 1.1),
      rotation: randomBetween(0, Math.PI * 2),
      rotationSpeed: randomBetween(-SETTINGS.maxRotationSpeed, SETTINGS.maxRotationSpeed)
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
      : width <= SETTINGS.tabletBreakpoint
        ? SETTINGS.tabletParticles
        : SETTINGS.desktopParticles;
    flakes.length = 0;
    for (let i = 0; i < count; i += 1) flakes.push(makeFlake(true));
  }

  function drawSnowflake(flake) {
    const armLength = flake.size / 2;
    const branchStart = armLength * 0.58;
    const branchLength = armLength * 0.34;
    const branchAngle = 0.78;

    context.beginPath();
    for (let arm = 0; arm < 6; arm += 1) {
      const angle = flake.rotation + arm * Math.PI / 3;
      const armX = Math.cos(angle);
      const armY = Math.sin(angle);

      context.moveTo(flake.x, flake.y);
      context.lineTo(flake.x + armX * armLength, flake.y + armY * armLength);

      const branchX = flake.x + armX * branchStart;
      const branchY = flake.y + armY * branchStart;
      for (let side = -1; side <= 1; side += 2) {
        const branchDirection = angle + side * branchAngle;
        context.moveTo(branchX, branchY);
        context.lineTo(
          branchX + Math.cos(branchDirection) * branchLength,
          branchY + Math.sin(branchDirection) * branchLength
        );
      }
    }

    context.strokeStyle = flake.color;
    context.globalAlpha = flake.opacity;
    context.lineWidth = Math.max(0.8, flake.size * 0.14);
    context.lineCap = 'round';
    context.stroke();
  }

  function draw(timestamp) {
    if (document.hidden || motionPreference.matches) {
      animationFrame = 0;
      return;
    }

    const delta = previousTime ? Math.min((timestamp - previousTime) / 1000, 0.05) : 0;
    previousTime = timestamp;
    context.clearRect(0, 0, width, height);

    for (let i = 0; i < flakes.length; i += 1) {
      const flake = flakes[i];
      flake.phase += flake.phaseSpeed * delta;
      flake.x += (flake.drift + Math.sin(flake.phase) * flake.wobble * 14) * delta;
      flake.y += flake.speed * delta;
      flake.rotation += flake.rotationSpeed * delta;

      if (flake.y - flake.size > height) {
        flake.y = -flake.size;
        flake.x = Math.random() * width;
      }
      if (flake.x < -flake.size) flake.x = width + flake.size;
      else if (flake.x > width + flake.size) flake.x = -flake.size;

      drawSnowflake(flake);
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
