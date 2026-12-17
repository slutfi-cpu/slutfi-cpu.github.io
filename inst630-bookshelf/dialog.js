// AI annotation: written by Claude (Anthropic) in December 2026 at Saja Lutfi's
// direction, from her proposal, Figma mockup and design references. See README.md.

// The Add and Edit dialog, including the Open Library search and cover upload.

import { searchBooks } from "./api.js";
import { STATUSES } from "./model.js";
import { renderResults } from "./view.js";

const COVER_WIDTH = 320;

const byId = (id) => document.getElementById(id);
const dialog = byId("book-dialog");
const form = byId("book-form");
const lookupForm = byId("lookup-form");
const lookupStatus = byId("lookup-status");
const lookupResults = byId("lookup-results");
const coverInput = byId("book-cover");
const coverPreview = byId("cover-preview");
const coverNote = byId("cover-note");

let current = { cover: "", pages: 0 };
let latestSearch = 0;
let onSave = () => {};

function setCover(cover) {
  current = { ...current, cover };
  coverPreview.hidden = !cover;
  byId("cover-remove").hidden = !cover;
  if (cover) coverPreview.src = cover;
  else coverPreview.removeAttribute("src");
}

function fillForm({ title = "", author = "", cover = "", pages = 0 }) {
  form.elements.title.value = title;
  form.elements.author.value = author;
  byId("title-error").textContent = "";
  coverInput.value = "";
  coverNote.textContent = "JPG or PNG";
  current = { ...current, pages };
  setCover(cover);
}

function clearSearch() {
  latestSearch += 1;
  lookupForm.reset();
  lookupStatus.textContent = "";
  lookupResults.replaceChildren();
}

function chooseResult(result) {
  fillForm(result);
  lookupResults.replaceChildren();
  lookupStatus.textContent = `Filled in ${result.title}. Pick a shelf, then add it.`;
  form.elements.status.focus();
}

async function runSearch(event) {
  event.preventDefault();
  const query = byId("lookup-query").value.trim();
  if (!query) {
    lookupStatus.textContent = "Type a title or an author first.";
    return;
  }
  latestSearch += 1;
  const thisSearch = latestSearch;
  lookupResults.replaceChildren();
  lookupStatus.textContent = "Searching Open Library…";
  try {
    const results = await searchBooks(query);
    // Ignore a slow answer if a newer search has started since.
    if (thisSearch !== latestSearch) return;
    lookupStatus.textContent = results.length
      ? "Results from Open Library"
      : `No books match “${query}”. Check the spelling, or fill it in below.`;
    renderResults(lookupResults, results, chooseResult);
  } catch {
    if (thisSearch !== latestSearch) return;
    lookupStatus.textContent =
      "Open Library didn’t respond. Search again, or fill it in below.";
  }
}

// Shrinks an uploaded picture so it fits in the browser's small storage space.
async function shrinkImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, COVER_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

async function handleUpload() {
  const [file] = coverInput.files;
  if (!file) return;
  try {
    setCover(await shrinkImage(file));
    coverNote.textContent = "Cover added.";
  } catch {
    coverInput.value = "";
    coverNote.textContent = "That file didn’t open. Try a JPG or PNG.";
  }
}

function handleSubmit(event) {
  event.preventDefault();
  const { title, author, status } = form.elements;
  if (!title.value.trim()) {
    byId("title-error").textContent = "Enter a book title.";
    title.focus();
    return;
  }
  const details = {
    title: title.value.trim(),
    author: author.value.trim(),
    status: status.value,
    ...current,
  };
  dialog.close();
  onSave(details);
}

// Opens the dialog empty, or filled in when a book is passed.
export function openBookDialog(book, saveHandler) {
  onSave = saveHandler;
  clearSearch();
  fillForm(book ?? {});
  form.elements.status.value = book?.status ?? "want";
  byId("lookup").hidden = Boolean(book);
  byId("dialog-title").textContent = book ? "Edit book" : "Add a book";
  byId("book-submit").textContent = book ? "Save changes" : "Add to shelf";
  dialog.showModal();
  (book ? form.elements.title : byId("lookup-query")).focus();
}

export function setUpDialog() {
  Object.entries(STATUSES).forEach(([value, label]) =>
    form.elements.status.add(new Option(label, value)),
  );
  lookupForm.noValidate = true;
  lookupForm.addEventListener("submit", runSearch);
  form.addEventListener("submit", handleSubmit);
  coverInput.addEventListener("change", handleUpload);
  byId("cover-remove").addEventListener("click", () => {
    setCover("");
    coverInput.value = "";
    coverInput.focus();
  });
  byId("dialog-close").addEventListener("click", () => dialog.close());
  byId("dialog-cancel").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", clearSearch);
}
