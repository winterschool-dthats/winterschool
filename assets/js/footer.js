(function () {
  'use strict';

  const image = document.querySelector('#footer-partners .footer-partners-image');
  const container = document.getElementById('footer-partners');
  if (!image || !container) return;

  const showImage = () => container.classList.add('has-image');
  image.addEventListener('load', showImage, { once: true });
  if (image.complete && image.naturalWidth > 0) showImage();
})();
