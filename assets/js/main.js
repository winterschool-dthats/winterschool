"use strict";

/* DevConf header treatment and smooth in-page navigation. */
const header = document.getElementById("header");
const navigation = document.getElementById("navigation");

function updateHeader() {
  if (header) header.classList.toggle("header-shrink", window.scrollY > 100);
}

window.addEventListener("load", updateHeader);
window.addEventListener("resize", updateHeader);
window.addEventListener("scroll", updateHeader, { passive: true });

document.querySelectorAll("a.scrollto[href^='#']").forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;

    event.preventDefault();
    const offset = header ? header.offsetHeight : 0;
    const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo({ top, behavior: "smooth" });

    if (navigation && navigation.classList.contains("show")) {
      navigation.classList.remove("show");
      const toggler = document.querySelector(".navbar-toggler");
      if (toggler) toggler.setAttribute("aria-expanded", "false");
    }
  });
});

if (window.Gumshoe && document.querySelector("#navigation")) {
  new Gumshoe("#navigation a.scrollto", { offset: header ? header.offsetHeight : 0 });
}
