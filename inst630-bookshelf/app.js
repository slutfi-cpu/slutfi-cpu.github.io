// AI annotation: written by Claude (Anthropic) in December 2026 at Saja Lutfi's
// direction, from her proposal, Figma mockup and design references. See README.md.

// Controller: connects what people do on the page to the model and the view.

import * as model from "./model.js";
import { openBookDialog, setUpDialog } from "./dialog.js";
import { loadFriends, getFriendsWith } from "./friends.js";
import { setUpFriendsPages, showFriends, showProfile } from "./friends-app.js";
import {
  element,
  renderFavorites,
  renderShelves,
  renderSummary,
} from "./view.js";

const THEMES = {
  paper: "Paper",
  espresso: "Espresso",
  sage: "Sage",
  blue: "Blue",
  clay: "Clay",
};
const TOAST_MS = 6000;

const byId = (id) => document.getElementById(id);
const shelvesNode = byId("shelves");
const toast = byId("toast");
const undoButton = byId("toast-undo");
const customizeToggle = byId("customize-toggle");
const wideScreen = window.matchMedia("(min-width: 800px)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let openId = null;
let filters = { query: "", minRating: 0 };
let settings = model.loadSettings();
let toastTimer;
let undo = null;

function bookSelector(id) {
  return `[data-book="${CSS.escape(id)}"]`;
}

function render() {
  const state = {
    ...settings,
    openId,
    isWide: wideScreen.matches,
    friendsWith: getFriendsWith,
  };
  renderShelves(shelvesNode, model.getShelves(filters), state, handlers);
  renderFavorites(byId("favorites"), model.getFavorites(), openFavorite);
  renderSummary(byId("summary"), model.getSummary());
}

// Opens a favorite on its own shelf, even if a search had hidden it.
function openFavorite(id) {
  clearFilters();
  openId = id;
  update({ focus: bookSelector(id) });
}

// Redraws the shelves, sliding books to their new places where the browser can.
// Focus is put back because the focused element was replaced.
function update({ focus, animate = true } = {}) {
  const draw = () => {
    render();
    const target = focus && shelvesNode.querySelector(focus);
    target?.focus({ preventScroll: true });
    shelvesNode
      .querySelector(".is-open")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const canAnimate =
    animate &&
    document.startViewTransition &&
    wideScreen.matches &&
    !reducedMotion.matches;
  if (canAnimate) document.startViewTransition(draw);
  else draw();
}

function showToast(text, undoAction = null) {
  clearTimeout(toastTimer);
  undo = undoAction;
  undoButton.hidden = !undoAction;
  toast.hidden = false;
  byId("toast-text").textContent = text;
  // A message with Undo stays until the next one, so nobody has to rush.
  if (!undoAction) {
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, TOAST_MS);
  }
}

function report(saved, text) {
  showToast(
    saved ? text : "Your browser’s storage is full, so this change won’t last.",
  );
}

const handlers = {
  onToggle(id) {
    openId = openId === id ? null : id;
    update({ focus: bookSelector(id) });
  },
  onRate(book, number) {
    // Choosing the same star again clears the rating.
    const rating = model.getBook(book.id).rating === number ? 0 : number;
    const saved = model.updateBook(book.id, { rating });
    update({ focus: `[data-star="${number}"]`, animate: false });
    report(saved, rating ? `Rated ${rating} out of 5.` : "Rating cleared.");
  },
  onFavorite(book) {
    const favorite = !book.favorite;
    const saved = model.updateBook(book.id, { favorite });
    update({ focus: "[data-favorite]", animate: false });
    report(
      saved,
      favorite
        ? `${book.title} added to Favorites.`
        : `${book.title} removed from Favorites.`,
    );
  },
  onMove(book, status) {
    const saved = model.updateBook(book.id, { status });
    update({ focus: "#move-book" });
    report(saved, `${book.title} moved to ${model.STATUSES[status]}.`);
  },
  onProgress(book, progress) {
    model.updateBook(book.id, { progress });
  },
  onReview(book, review) {
    if (!model.updateBook(book.id, { review })) report(false);
  },
  onDeleteReview(book, review) {
    model.updateBook(book.id, { review: "" });
    update({ focus: "#review", animate: false });
    showToast("Review deleted.", () => model.updateBook(book.id, { review }));
  },
  onEdit(id) {
    openBookDialog(model.getBook(id), (details) => {
      const saved = model.updateBook(id, details);
      update({ focus: bookSelector(id) });
      report(saved, "Changes saved.");
    });
  },
  onRemove(book) {
    const removed = model.removeBook(book.id);
    openId = null;
    update();
    showToast(`${book.title} removed.`, () => model.restoreBook(removed));
    undoButton.focus();
  },
};

function addBook() {
  if (byId("page-shelf").hidden) location.hash = "shelf";
  openBookDialog(null, (details) => {
    const { book, saved } = model.addBook(details);
    clearFilters();
    openId = book.id;
    update({ focus: bookSelector(book.id) });
    report(saved, `${book.title} added to ${model.STATUSES[book.status]}.`);
  });
}

// A new book could be hidden by an old search, so start from a clean view.
function clearFilters() {
  filters = { query: "", minRating: 0 };
  byId("search").value = "";
  byId("rating-filter").value = "0";
}

function applySettings(changes) {
  settings = model.updateSettings(changes);
  document.body.dataset.theme = settings.theme;
  shelvesNode.dataset.view = settings.view;
  byId("decorations").checked = settings.decorations;
  document.querySelectorAll("button[data-view]").forEach((button) => {
    const isCurrent = button.dataset.view === settings.view;
    button.setAttribute("aria-pressed", String(isCurrent));
  });
}

function createThemeOptions() {
  const options = Object.entries(THEMES).map(([value, label]) => {
    const radio = element("input", {
      type: "radio",
      name: "theme",
      value,
      checked: value === settings.theme,
    });
    radio.addEventListener("change", () => applySettings({ theme: value }));
    return element(
      "label",
      {},
      radio,
      element("span", { className: "swatch", dataset: { theme: value } }),
      label,
    );
  });
  byId("theme-options").append(...options);
}

function setUpControls() {
  byId("open-add").addEventListener("click", addBook);
  customizeToggle.addEventListener("click", () => {
    const panel = byId("customize");
    panel.hidden = !panel.hidden;
    customizeToggle.setAttribute("aria-expanded", String(!panel.hidden));
  });
  byId("search").addEventListener("input", (event) => {
    filters = { ...filters, query: event.target.value };
    update({ animate: false });
  });
  byId("rating-filter").addEventListener("change", (event) => {
    filters = { ...filters, minRating: Number(event.target.value) };
    update();
  });
  byId("decorations").addEventListener("change", (event) => {
    applySettings({ decorations: event.target.checked });
    update({ animate: false });
  });
  document.querySelectorAll("button[data-view]").forEach((button) =>
    button.addEventListener("click", () => {
      applySettings({ view: button.dataset.view });
      update();
    }),
  );
  undoButton.addEventListener("click", () => {
    undo?.();
    update();
    showToast("Undone.");
    byId("open-add").focus();
  });
  document.addEventListener("keydown", (event) => {
    const dialogIsOpen = document.querySelector("dialog[open]");
    if (event.key === "Escape" && openId && !dialogIsOpen) {
      handlers.onToggle(openId);
    }
  });
  wideScreen.addEventListener("change", () => update({ animate: false }));
}

// The address decides which page shows, so the Back button works.
function showPage({ moveFocus = true } = {}) {
  const [page, personId] = location.hash.slice(1).split("/");
  const isFriends = page === "friends";
  const hasProfile = isFriends && personId && showProfile(personId);
  const current = hasProfile ? "profile" : isFriends ? "friends" : "shelf";
  if (current === "friends") showFriends();
  if (current === "shelf") update({ animate: false });

  ["shelf", "friends", "profile"].forEach((name) => {
    byId(`page-${name}`).hidden = name !== current;
  });
  document.querySelectorAll("[data-page-link]").forEach((link) => {
    const isCurrent =
      link.dataset.pageLink === (isFriends ? "friends" : "shelf");
    if (isCurrent) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  customizeToggle.hidden = current !== "shelf";
  if (moveFocus) {
    window.scrollTo(0, 0);
    byId(`page-${current}`).querySelector("h1").focus();
  }
}

async function start() {
  setUpDialog();
  applySettings({});
  createThemeOptions();
  setUpControls();
  try {
    await Promise.all([model.loadBooks(), loadFriends()]);
    setUpFriendsPages({ onMessage: showToast });
    showPage({ moveFocus: false });
    window.addEventListener("hashchange", showPage);
  } catch {
    shelvesNode.replaceChildren(
      element("p", {
        className: "loading",
        textContent: "Your books didn’t load. Refresh the page to try again.",
      }),
    );
  }
}

start();
