"use strict";

const edition = document.body.dataset.edition;
const byId = (id) => document.getElementById(id);
let visit;

function track(event, properties = {}) {
  if (
    location.hostname !== "zhouyuzhouyu.github.io" ||
    navigator.doNotTrack === "1" ||
    navigator.globalPrivacyControl === true
  )
    return;
  if (!visit) {
    visit = crypto.randomUUID();
    try {
      const key = "dragon_shooter_web_visit";
      visit = sessionStorage.getItem(key) || visit;
      sessionStorage.setItem(key, visit);
    } catch {
      /* Storage can be disabled. Use a per-page visit instead. */
    }
  }
  const payload = {
    api_key: gameSite.projectToken,
    distinct_id: visit,
    event,
    properties: {
      game: "dragon_shooter",
      channel: "website",
      edition,
      ...properties,
      $process_person_profile: false,
      $geoip_disable: true,
    },
  };
  fetch("https://us.i.posthog.com/i/v0/e/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  }).catch(() => {});
}

function markSelection(key, button) {
  if (button.getAttribute("aria-pressed") === "true") return false;
  for (const option of document.querySelectorAll(`[data-${key}]`)) {
    option.setAttribute("aria-pressed", String(option === button));
  }
  return true;
}

const screen = byId("screen");
const lightbox = byId("lightbox");
const fullLink = document.querySelector("[data-fullscreen]");
let currentShot = "battle";

document.addEventListener("click", (event) => {
  const button = event.target.closest("button, a");
  if (!button) return;
  const { action, weapon, stage, shot } = button.dataset;
  if (action) track("ds_web_link_clicked", { destination: action });
  if (weapon && markSelection("weapon", button)) {
    const item = gameSite.weapons[weapon];
    byId("weapon-title").textContent = item.en;
    byId("weapon-name").textContent = item.name;
    byId("weapon-description").textContent = item.note;
    const art = byId("weapon-art");
    art.src =
      weapon === "base_pulse" ? "assets/cannon.webp" : `assets/${weapon}.webp`;
    art.alt = item.name + (weapon === "base_pulse" ? "主题插画" : "游戏图标");
    art.classList.toggle("is-icon", weapon !== "base_pulse");
    track("ds_web_weapon_viewed", { weapon });
  }
  if (stage && markSelection("stage", button)) {
    const item = gameSite.stages[stage];
    byId("stage-number").textContent = stage.padStart(2, "0");
    byId("stage-title").textContent = item.name;
    byId("stage-note").textContent = item.note;
    byId("stage-segments").textContent = item.segments;
    byId("stage-chests").textContent = item.chests;
    document.querySelector(".chart-caption span").textContent =
      `已选第 ${stage} 关 · ${item.name}`;
    track("ds_web_stage_viewed", { stage: Number(stage) });
  }
  if (shot && markSelection("shot", button)) {
    currentShot = shot;
    screen.src = `assets/${shot}.webp`;
    screen.alt = gameSite.shots[shot][0] + "实机截图";
    fullLink.href = screen.src;
    byId("shot-caption").textContent = gameSite.shots[shot][1];
    track("ds_web_screenshot_selected", { shot });
    observeScreenshot();
  }
  if (button === fullLink && typeof lightbox.showModal === "function") {
    event.preventDefault();
    byId("lightbox-image").src = screen.src;
    byId("lightbox-image").alt = screen.alt;
    lightbox.showModal();
    track("ds_web_screenshot_viewed", {
      shot: currentShot,
      display: "expanded",
    });
  }
  if (button === byId("close-lightbox")) lightbox.close();
});
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});
// Each newly selected screenshot counts as viewed once it actually enters the viewport.
const screenshotObserver = new IntersectionObserver(
  (entries) => {
    if (
      !entries.some(
        (entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5,
      )
    )
      return;
    track("ds_web_screenshot_viewed", {
      shot: currentShot,
      display: "gallery",
    });
    screenshotObserver.unobserve(screen);
  },
  { threshold: 0.5 },
);

function observeScreenshot() {
  screenshotObserver.unobserve(screen);
  screenshotObserver.observe(screen);
}

const featured =
  edition === "arsenal"
    ? { featured_weapon: "base_pulse" }
    : edition === "atlas"
      ? { featured_stage: 1 }
      : {};
track("ds_web_page_viewed", featured);
observeScreenshot();
