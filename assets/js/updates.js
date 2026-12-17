(function () {
  "use strict";

  const section = document.getElementById("latest-updates-section");
  const list = document.getElementById("latest-updates-list");
  if (!section || !list) return;

  const categories = new Set(["Programme", "Venue", "Registration", "Social Activities", "General"]);
  const dateFormatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC"
  });

  function parseDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T12:00:00Z`);
    return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
  }

  function createLink(href, title) {
    if (typeof href !== "string" || !href.trim()) return null;
    const value = href.trim();
    let destination;

    if (value.startsWith("#")) {
      let anchorId;
      try {
        anchorId = decodeURIComponent(value.slice(1));
      } catch (_) {
        return null;
      }
      if (!document.getElementById(anchorId)) return null;
      destination = value;
    } else {
      let url;
      try {
        url = new URL(value, window.location.href);
      } catch (_) {
        return null;
      }
      if (url.protocol !== "https:" && url.protocol !== "http:") return null;
      destination = url.href;
    }

    const link = document.createElement("a");
    link.className = "latest-update-link";
    link.href = destination;
    link.textContent = "Go to update";
    link.setAttribute("aria-label", `Go to update: ${title}`);
    if (/^https?:\/\//i.test(destination) && new URL(destination, window.location.href).origin !== window.location.origin) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    return link;
  }

  function createCard(update) {
    const card = document.createElement("article");
    card.className = "latest-update-card";
    if (update.urgent === true) card.classList.add("latest-update-card--urgent");

    const meta = document.createElement("div");
    meta.className = "latest-update-meta";

    const category = document.createElement("span");
    category.className = "latest-update-category";
    category.textContent = update.category;
    meta.appendChild(category);

    if (update.pinned === true) {
      const pinned = document.createElement("span");
      pinned.className = "latest-update-pinned";
      pinned.textContent = "Pinned";
      meta.appendChild(pinned);
    }
    if (update.urgent === true) {
      const urgent = document.createElement("span");
      urgent.className = "latest-update-urgent-label";
      urgent.textContent = "Urgent";
      meta.appendChild(urgent);
    }

    const date = document.createElement("time");
    date.className = "latest-update-date";
    date.dateTime = update.date;
    date.textContent = dateFormatter.format(update.parsedDate);

    const heading = document.createElement("h3");
    heading.className = "latest-update-title";
    heading.textContent = update.title;

    const message = document.createElement("p");
    message.className = "latest-update-message";
    message.textContent = update.message;

    card.append(meta, date, heading, message);
    const link = createLink(update.link, update.title);
    if (link) card.appendChild(link);
    return card;
  }

  fetch("assets/data/updates.json")
    .then((response) => {
      if (!response.ok) throw new Error(`Updates request failed (${response.status}).`);
      return response.json();
    })
    .then((data) => {
      if (!data || !Array.isArray(data.announcements)) throw new Error("Updates data must contain an announcements array.");

      const active = data.announcements
        .filter((item) => item && item.active === true
          && typeof item.id === "string" && item.id.trim()
          && typeof item.title === "string" && item.title.trim()
          && typeof item.message === "string" && item.message.trim()
          && categories.has(item.category))
        .map((item) => ({ ...item, parsedDate: parseDate(item.date) }))
        .filter((item) => item.parsedDate)
        .sort((a, b) => Number(b.pinned === true) - Number(a.pinned === true)
          || b.parsedDate.getTime() - a.parsedDate.getTime())
        .slice(0, 3);

      if (!active.length) return;
      const cards = document.createDocumentFragment();
      active.forEach((item) => cards.appendChild(createCard(item)));
      list.appendChild(cards);
      section.hidden = false;
    })
    .catch((error) => {
      section.hidden = true;
      console.error("Could not load Latest Updates.", error);
    });
})();
