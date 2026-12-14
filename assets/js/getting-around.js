(function () {
  "use strict";

  const app = document.getElementById("getting-around-app");
  if (!app) return;

  function addText(parent, tagName, className, value) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = value;
    parent.appendChild(element);
    return element;
  }

  function makeExternalLink(label, url, className) {
    const link = document.createElement("a");
    link.className = className || "mobility-link";
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label;
    const icon = document.createElement("i");
    icon.className = "fas fa-external-link-alt ms-1";
    icon.setAttribute("aria-hidden", "true");
    link.appendChild(icon);
    return link;
  }

  function makeCard(card) {
    const column = document.createElement("div");
    column.className = "col-12 col-md-6 col-xl-3";

    const article = document.createElement("article");
    article.className = "getting-around-card h-100";

    const visual = document.createElement("div");
    visual.className = "mobility-card-visual";
    visual.setAttribute("aria-hidden", "true");
    const icon = document.createElement("span");
    icon.className = "mobility-card-icon";
    const glyph = document.createElement("i");
    glyph.className = `fas ${card.icon}`;
    icon.appendChild(glyph);
    const visualLabel = document.createElement("span");
    visualLabel.className = "mobility-card-visual-label";
    visualLabel.textContent = card.visualLabel;
    visual.append(icon, visualLabel);

    const body = document.createElement("div");
    body.className = "mobility-card-body";
    addText(body, "h3", "h5 mobility-card-title", card.title);
    addText(body, "p", "mobility-card-description", card.description);

    if (Array.isArray(card.points) && card.points.length) {
      const points = document.createElement("ul");
      points.className = "mobility-card-points list-unstyled";
      card.points.forEach((point) => {
        const item = document.createElement("li");
        const label = document.createElement("strong");
        label.textContent = `${point.label}: `;
        const text = document.createElement("span");
        text.textContent = point.text;
        item.append(label, text);
        points.appendChild(item);
      });
      body.appendChild(points);
    }

    if (card.link && card.link.label && card.link.url) {
      const link = makeExternalLink(card.link.label, card.link.url, "mobility-link mt-auto");
      body.appendChild(link);
    }
    article.append(visual, body);
    column.appendChild(article);
    return column;
  }

  function render(data) {
    if (!data || !data.title || !data.subtitle || !data.description || !Array.isArray(data.cards) || data.cards.length !== 4 || !Array.isArray(data.resources)) {
      throw new Error("The local transport content is incomplete.");
    }

    app.replaceChildren();
    const heading = addText(app, "h2", "section-heading text-center mb-2", data.title);
    heading.id = "getting-around-heading";
    addText(app, "p", "getting-around-subtitle text-center mb-2", data.subtitle);
    addText(app, "p", "section-intro single-col-max mx-auto text-center mb-4", data.description);

    const grid = document.createElement("div");
    grid.className = "row g-3 align-items-stretch";
    data.cards.forEach((card) => grid.appendChild(makeCard(card)));
    app.appendChild(grid);

    const resources = document.createElement("div");
    resources.className = "mobility-resources mt-4";
    addText(resources, "h3", "h6 mobility-resources-heading mb-2", "Useful resources");
    const links = document.createElement("div");
    links.className = "mobility-resource-links";
    data.resources.forEach((resource) => {
      const item = document.createElement("div");
      item.className = "mobility-resource-item";
      item.appendChild(makeExternalLink(resource.label, resource.url, "mobility-resource-link"));
      addText(item, "span", "mobility-resource-description", resource.description);
      links.appendChild(item);
    });
    resources.appendChild(links);
    app.appendChild(resources);
  }

  fetch("assets/data/getting-around.json")
    .then((response) => {
      if (!response.ok) throw new Error(`The server returned ${response.status} while loading local transport information.`);
      return response.json();
    })
    .then(render)
    .catch((error) => {
      console.error("Unable to load Getting Around content:", error);
      const message = document.createElement("p");
      message.className = "getting-around-error";
      message.setAttribute("role", "alert");
      message.textContent = "Local transport information could not be loaded. Please try again later.";
      app.replaceChildren(message);
    });
})();
