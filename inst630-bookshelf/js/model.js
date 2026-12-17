// AI annotation: written by Claude (Anthropic) in December 2026 at Saja Lutfi's
// direction, from her proposal, Figma mockup and design references. See README.md.

// Model: the books and display settings, and saving them in the browser.
// Nothing in this file touches the page.

const BOOKS_KEY = "shelf-notes-my-books";
const SETTINGS_KEY = "shelf-notes-settings";
const EARLIER_KEYS = [
  "shelf-notes-library",
  "shelf-notes-books",
  "personal-bookshelf-v1",
];

export const STATUSES = {
  reading: "Currently Reading",
  want: "Want to Read",
  finished: "Finished",
};

export const STYLE_COUNT = 12;

let books = [];
let settings = { theme: "paper", view: "spines", decorations: true };

export function readSaved(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

// Returns false when the browser refuses, for example when storage is full.
export function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Fills in anything missing so the rest of the app can trust every book.
function normalize(book, index = 0) {
  return {
    id: String(book.id),
    title: book.title,
    author: book.author || "",
    status: book.status in STATUSES ? book.status : "want",
    rating: book.rating || 0,
    review: book.review || "",
    progress: book.progress || 0,
    pages: book.pages || 300,
    style: book.style ?? index % STYLE_COUNT,
    cover: book.cover || "",
    favorite: Boolean(book.favorite),
  };
}

function isBook(value) {
  return Boolean(value && value.id && typeof value.title === "string");
}

// Earlier versions came with different starting books. Keep only the ones the
// reader added, and show them alongside the current set.
function getEarlierBooks(samples) {
  const sampleIds = samples.map((book) => book.id);
  const earlier = EARLIER_KEYS.map(readSaved).find(Array.isArray) ?? [];
  return earlier
    .filter(isBook)
    .filter(
      ({ id }) => !/^(figma|sample)-/.test(id) && !sampleIds.includes(id),
    );
}

export async function loadBooks() {
  const saved = readSaved(BOOKS_KEY);
  if (Array.isArray(saved)) {
    books = saved.filter(isBook).map(normalize);
    return;
  }
  const response = await fetch("data/books.json");
  if (!response.ok) throw new Error(`Books file returned ${response.status}`);
  const samples = await response.json();
  books = [...samples, ...getEarlierBooks(samples)].map(normalize);
}

export function loadSettings() {
  settings = { ...settings, ...readSaved(SETTINGS_KEY) };
  return settings;
}

export function updateSettings(changes) {
  settings = { ...settings, ...changes };
  write(SETTINGS_KEY, settings);
  return settings;
}

export function getBook(id) {
  return books.find((book) => book.id === id);
}

export function addBook(details) {
  const id = `book-${Date.now().toString(36)}-${books.length}`;
  const book = normalize({ ...details, id }, books.length);
  books = [...books, book];
  return { book, saved: write(BOOKS_KEY, books) };
}

export function updateBook(id, changes) {
  books = books.map((book) =>
    book.id === id ? { ...book, ...changes } : book,
  );
  return write(BOOKS_KEY, books);
}

// Returns what restoreBook needs to undo the removal.
export function removeBook(id) {
  const index = books.findIndex((book) => book.id === id);
  const book = books[index];
  books = books.filter((item) => item.id !== id);
  write(BOOKS_KEY, books);
  return { book, index };
}

export function restoreBook({ book, index }) {
  books = [...books.slice(0, index), book, ...books.slice(index)];
  write(BOOKS_KEY, books);
}

export function getShelves({ query, minRating }) {
  const search = query.trim().toLowerCase();
  return Object.entries(STATUSES).map(([status, label]) => {
    const all = books.filter((book) => book.status === status);
    const visible = all.filter(
      (book) =>
        book.rating >= minRating &&
        `${book.title} ${book.author}`.toLowerCase().includes(search),
    );
    return { status, label, total: all.length, books: visible };
  });
}

export function getFavorites() {
  return books.filter((book) => book.favorite);
}

export function hasBook(title) {
  return books.some((book) => book.title === title);
}

export function getSummary() {
  const counts = books.reduce(
    (total, book) => ({ ...total, [book.status]: total[book.status] + 1 }),
    { reading: 0, want: 0, finished: 0 },
  );
  return { total: books.length, ...counts };
}
