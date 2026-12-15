(function () {
  "use strict";

  const app = document.getElementById("programme-app");
  const eventMeta = document.getElementById("programme-event-meta");
  if (!app) return;

  const minutesFromTime = (time) => {
    if (typeof time !== "string" || !/^\d{2}:\d{2}$/.test(time)) return null;
    const [hours, minutes] = time.split(":").map(Number);
    if (hours > 23 || minutes > 59) return null;
    return hours * 60 + minutes;
  };

  const formatDate = (date, options) => new Intl.DateTimeFormat("en-GB", options).format(new Date(`${date}T12:00:00`));

  function showError(message) {
    app.replaceChildren();
    const notice = document.createElement("div");
    notice.className = "programme-error";
    notice.setAttribute("role", "alert");
    notice.textContent = message;
    app.appendChild(notice);
  }

  function validateData(data) {
    if (!data || !Array.isArray(data.days) || !data.days.length || !Array.isArray(data.categories)) {
      throw new Error("The programme data is missing its days or categories.");
    }
    const categoryIds = new Set(data.categories.map((category) => category.id));
    const sessionIds = new Set();
    data.days.forEach((day) => {
      if (!day.date || !day.weekday || !day.heading || !day.location || !Array.isArray(day.sessions)) {
        throw new Error("A programme day is missing its date, weekday, heading, location, or sessions list.");
      }
      const actualWeekday = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(new Date(`${day.date}T12:00:00Z`));
      if (actualWeekday !== day.weekday) {
        throw new Error(`The weekday does not match the date for ${day.date}.`);
      }
      day.sessions.forEach((session) => {
        if (!session.id || !session.title || !categoryIds.has(session.category) || sessionIds.has(session.id)) {
          throw new Error(`A session has a missing or duplicate ID, title, or category: ${session.id || "(no ID)"}.`);
        }
        sessionIds.add(session.id);
        const hasStart = session.startTime !== null && session.startTime !== undefined && session.startTime !== "";
        const hasEnd = session.endTime !== null && session.endTime !== undefined && session.endTime !== "";
        const hasTimeLabel = typeof session.timeLabel === "string" && session.timeLabel.trim() !== "";
        if (hasStart !== hasEnd || (hasStart && (minutesFromTime(session.startTime) === null || minutesFromTime(session.endTime) === null || minutesFromTime(session.endTime) <= minutesFromTime(session.startTime))) || (!hasStart && !hasTimeLabel) || (hasTimeLabel && session.timeLabel !== "TBD" && minutesFromTime(session.timeLabel) === null)) {
          throw new Error(`Session ${session.id} has invalid start or end times.`);
        }
      });
    });
  }

  function buildLegend(categories) {
    const legend = document.createElement("ul");
    legend.className = "programme-legend list-unstyled";
    legend.setAttribute("aria-label", "Programme categories");
    categories.forEach((category) => {
      const item = document.createElement("li");
      item.className = "programme-legend-item";
      const swatch = document.createElement("span");
      swatch.className = "programme-legend-swatch";
      swatch.setAttribute("aria-hidden", "true");
      if (/^#[\da-f]{6}$/i.test(category.color || "")) swatch.style.backgroundColor = category.color;
      const label = document.createElement("span");
      label.textContent = category.label;
      item.append(swatch, label);
      legend.appendChild(item);
    });
    return legend;
  }

  function setCategoryColor(element, category, categoriesById) {
    const categoryInfo = categoriesById.get(category);
    const color = categoryInfo ? categoryInfo.color : null;
    element.classList.add("programme-category-card");
    if (/^#[\da-f]{6}$/i.test(color || "")) element.style.setProperty("--category-color", color);
  }

  function appendOptionalDetail(container, label, value) {
    if (!value || !String(value).trim()) return;
    const line = document.createElement("p");
    line.className = "programme-detail-line";
    const term = document.createElement("strong");
    term.textContent = `${label}: `;
    const text = document.createElement("span");
    text.textContent = value;
    line.append(term, text);
    container.appendChild(line);
  }

  function makeSessionCard(session, categoriesById, isTimed) {
    const card = document.createElement("details");
    card.className = "programme-session";
    setCategoryColor(card, session.category, categoriesById);

    const summary = document.createElement("summary");
    summary.className = "programme-session-summary";
    if (isTimed) {
      const time = document.createElement("span");
      time.className = "programme-session-time";
      time.textContent = `${session.startTime}\u2013${session.endTime}`;
      summary.appendChild(time);
    } else {
      const time = document.createElement("span");
      time.className = "programme-session-time programme-time-unspecified";
      time.textContent = session.timeLabel || "TBD";
      if (session.timeLabel === "TBD") time.classList.add("programme-time-unspecified");
      summary.appendChild(time);
    }
    const title = document.createElement("span");
    title.className = "programme-session-title";
    title.textContent = session.title;
    summary.appendChild(title);
    card.appendChild(summary);

    const details = document.createElement("div");
    details.className = "programme-session-details";
    const category = categoriesById.get(session.category);
    if (category) appendOptionalDetail(details, "Category", category.label);
    appendOptionalDetail(details, "Description", session.description);
    appendOptionalDetail(details, "Speaker", session.speaker);
    appendOptionalDetail(details, "Affiliation", session.affiliation);
    appendOptionalDetail(details, "Location", session.location);
    appendOptionalDetail(details, "Responsible", session.responsible);
    appendOptionalDetail(details, "Track", session.track);
    appendOptionalDetail(details, "Timing note", session.timingNote);
    if (!details.childElementCount) appendOptionalDetail(details, "Details", "No additional information is listed in the source.");
    card.appendChild(details);
    return card;
  }

  function assignLanes(sessions) {
    const sorted = [...sessions].sort((a, b) => minutesFromTime(a.startTime) - minutesFromTime(b.startTime) || minutesFromTime(a.endTime) - minutesFromTime(b.endTime) || a.id.localeCompare(b.id));
    const laneEnds = [];
    sorted.forEach((session) => {
      const start = minutesFromTime(session.startTime);
      const end = minutesFromTime(session.endTime);
      let lane = laneEnds.findIndex((laneEnd) => laneEnd <= start);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = end;
      session._lane = lane;
    });
    sorted.forEach((session) => {
      const overlapping = sorted.filter((other) => minutesFromTime(other.startTime) < minutesFromTime(session.endTime) && minutesFromTime(other.endTime) > minutesFromTime(session.startTime));
      session._laneCount = Math.max(1, ...overlapping.map((other) => other._lane + 1));
    });
    return sorted;
  }

  function buildTimeline(sessions, categoriesById) {
    const timeline = document.createElement("div");
    timeline.className = "programme-timeline";
    const track = document.createElement("div");
    track.className = "programme-timeline-track";
    const scale = 2;
    const first = Math.min(...sessions.map((session) => minutesFromTime(session.startTime)));
    const last = Math.max(...sessions.map((session) => minutesFromTime(session.endTime)));
    const duration = last - first;
    track.style.height = `${duration * scale}px`;

    const firstTick = Math.ceil(first / 60) * 60;
    for (let tick = firstTick; tick <= last; tick += 60) {
      const marker = document.createElement("div");
      marker.className = "programme-hour-marker";
      marker.style.top = `${(tick - first) * scale}px`;
      const label = document.createElement("span");
      label.className = "programme-hour-label";
      label.textContent = `${String(Math.floor(tick / 60)).padStart(2, "0")}:00`;
      marker.appendChild(label);
      track.appendChild(marker);
    }

    const laneSessions = assignLanes(sessions);
    laneSessions.forEach((session) => {
      const top = (minutesFromTime(session.startTime) - first) * scale;
      const height = (minutesFromTime(session.endTime) - minutesFromTime(session.startTime)) * scale;
      const laneCount = session._laneCount;
      const width = 94 / laneCount;
      const left = 3 + session._lane * width;
      const card = makeSessionCard(session, categoriesById, true);
      card.classList.add("programme-session-positioned");
      if (height < 52) card.classList.add("programme-session-compact");
      card.style.top = `${top}px`;
      card.style.height = `${height}px`;
      card.style.left = `${left}%`;
      card.style.width = `${width - 1}%`;
      card.style.setProperty("--session-height", `${height}px`);
      card.style.zIndex = String(session._lane + 1);
      track.appendChild(card);
      delete session._lane;
      delete session._laneCount;
    });
    timeline.appendChild(track);
    return timeline;
  }

  function buildDayPanel(day, index, categoriesById, venue) {
    const panel = document.createElement("section");
    panel.id = `programme-panel-${index}`;
    panel.className = "programme-day-panel";
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", `programme-day-${index}`);

    const heading = document.createElement("h3");
    heading.className = "programme-day-heading";
    heading.textContent = day.heading;
    panel.appendChild(heading);

    const locationLine = document.createElement("p");
    locationLine.className = "programme-day-location";
    const locationLabel = document.createElement("strong");
    locationLabel.textContent = "Location: ";
    locationLine.appendChild(locationLabel);
    if (day.location === "venue" && venue) {
      const venueLink = document.createElement("a");
      venueLink.href = venue.sectionUrl || "#venue-section";
      venueLink.textContent = `${venue.name} \u2014 ${venue.address}`;
      locationLine.appendChild(venueLink);
    } else {
      locationLine.appendChild(document.createTextNode(day.location));
    }
    panel.appendChild(locationLine);

    const timed = day.sessions.filter((session) => minutesFromTime(session.startTime) !== null && minutesFromTime(session.endTime) !== null);
    const untimed = day.sessions.filter((session) => minutesFromTime(session.startTime) === null || minutesFromTime(session.endTime) === null);
    const singleTime = untimed.filter((session) => session.timeLabel && session.timeLabel !== "TBD");
    const toBeConfirmed = untimed.filter((session) => !session.timeLabel || session.timeLabel === "TBD");
    if (timed.length) {
      panel.appendChild(buildTimeline(timed, categoriesById));
    } else if (!singleTime.length && !toBeConfirmed.length) {
      const noTimes = document.createElement("p");
      noTimes.className = "programme-no-timed-sessions";
      noTimes.textContent = "No timed sessions are listed for this day.";
      panel.appendChild(noTimes);
    }

    function appendSessionList(title, sessions) {
      if (!sessions.length) return;
      const heading = document.createElement("h4");
      heading.className = "programme-untimed-heading";
      heading.textContent = title;
      panel.appendChild(heading);
      const list = document.createElement("div");
      list.className = "programme-untimed-list";
      sessions.forEach((session) => list.appendChild(makeSessionCard(session, categoriesById, false)));
      panel.appendChild(list);
    }
    appendSessionList("Single-time entries", singleTime);
    appendSessionList("Time to be confirmed", toBeConfirmed);
    return panel;
  }

  function renderProgramme(data) {
    const categoriesById = new Map(data.categories.map((category) => [category.id, category]));
    if (eventMeta && data.eventTitle && data.dateRange && data.dateRange.start && data.dateRange.end) {
      eventMeta.textContent = `${data.eventTitle} \u00b7 ${formatDate(data.dateRange.start, { day: "numeric", month: "long" })}\u2013${formatDate(data.dateRange.end, { day: "numeric", month: "long", year: "numeric" })}`;
    }

    app.replaceChildren(buildLegend(data.categories));
    const tabs = document.createElement("div");
    tabs.className = "programme-day-tabs nav nav-pills";
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Programme day");
    const panels = document.createElement("div");
    panels.className = "programme-day-panels";
    const dayPanels = [];

    data.days.forEach((day, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "programme-day-tab nav-link";
      button.id = `programme-day-${index}`;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", `programme-panel-${index}`);
      button.setAttribute("aria-selected", index === 0 ? "true" : "false");
      button.tabIndex = index === 0 ? 0 : -1;
      button.textContent = `${day.weekday} \u00b7 ${formatDate(day.date, { day: "numeric", month: "short" })}`;
      button.addEventListener("click", () => selectDay(index, false));
      button.addEventListener("keydown", (event) => {
        let next = index;
        if (event.key === "ArrowRight") next = (index + 1) % data.days.length;
        else if (event.key === "ArrowLeft") next = (index - 1 + data.days.length) % data.days.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = data.days.length - 1;
        else return;
        event.preventDefault();
        selectDay(next, true);
      });
      tabs.appendChild(button);
      const panel = buildDayPanel(day, index, categoriesById, data.venue);
      panel.hidden = index !== 0;
      panels.appendChild(panel);
      dayPanels.push(panel);
    });

    function selectDay(index, moveFocus) {
      Array.from(tabs.children).forEach((tab, tabIndex) => {
        const selected = tabIndex === index;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        tab.tabIndex = selected ? 0 : -1;
        tab.classList.toggle("active", selected);
      });
      dayPanels.forEach((panel, panelIndex) => { panel.hidden = panelIndex !== index; });
      if (moveFocus) tabs.children[index].focus();
    }

    app.append(tabs, panels);
    selectDay(0, false);
  }

  fetch("assets/data/programme.json")
    .then((response) => {
      if (!response.ok) throw new Error(`The server returned ${response.status} while loading the programme.`);
      return response.json();
    })
    .then((data) => {
      validateData(data);
      renderProgramme(data);
    })
    .catch((error) => {
      console.error("Unable to load the Winter School programme:", error);
      showError("The programme data could not be loaded. Please try again later or contact the organisers.");
    });
})();
