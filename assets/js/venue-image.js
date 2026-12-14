(function () {
  "use strict";

  const photo = document.querySelector(".venue-photo");
  const image = photo && photo.querySelector(".venue-photo-image");
  if (!photo || !image) return;

  function showImageWhenAvailable() {
    photo.classList.toggle("has-image", image.naturalWidth > 0);
  }

  image.addEventListener("load", showImageWhenAvailable);
  image.addEventListener("error", () => photo.classList.remove("has-image"));

  if (image.complete) showImageWhenAvailable();
})();
