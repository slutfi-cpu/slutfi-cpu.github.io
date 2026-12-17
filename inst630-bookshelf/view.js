// AI annotation: written by Claude (Anthropic) in December 2026 at Saja Lutfi's
// direction, from her proposal, Figma mockup and design references. See README.md.

// View: builds the page from the data it is given.
// It never changes the data. It only calls the handlers that app.js passes in.

import { STATUSES } from "./model.js";

const DECORATIONS = { reading: "mug", want: "plant", finished: "vase" };
const TALLEST_SPINE = 318;
const LONG_TITLE = 24;
// Styles set in the condensed typeface, which fits more letters in a line.
const NARROW_STYLES = [0, 5, 9];

// Creates an element, sets its properties and attributes, and adds children.
export function element(tag, options = {}, ...children) {
  const { attributes = {}, dataset = {}, ...properties } = options;
  const node = Object.assign(document.createElement(tag), properties);
  Object.entries(attributes).forEach(([name, value]) =>
    node.setAttribute(name, value),
  );
  Object.assign(node.dataset, dataset);
  node.append(...children.filter(Boolean));
  return node;
}

function svgIcon(className, viewBox, path) {
  const namespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(namespace, "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("class", className);
  svg.setAttribute("aria-hidden", "true");
  const shape = document.createElementNS(namespace, "path");
  shape.setAttribute("d", path);
  svg.append(shape);
  return svg;
}

const starIcon = () =>
  svgIcon(
    "star",
    "0 0 24 24",
    "M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z",
  );

const heartIcon = () =>
  svgIcon(
    "heart",
    "0 0 14 13",
    "M7 12.5S.5 8.600.5 4.300A3.400 3.400 0 0 1 7 2.800a3.400 3.400 0 0 1 6.500 1.500C13.500 8.600 7 12.500 7 12.500z",
  );

const closeIcon = () => svgIcon("close", "0 0 16 16", "M3 3l10 10M13 3L3 13");

const ribbonIcon = () =>
  svgIcon("ribbon", "0 0 16 22", "M1 0H15V21L8 15.5L1 21Z");

export const icons = { heart: heartIcon };

// Longer books get thicker spines. Height varies a little so the row looks real.
function spineSize(book) {
  const width = Math.min(78, Math.max(40, Math.round(26 + book.pages / 9)));
  const height = TALLEST_SPINE - ((book.style * 29) % 74);
  return { width, height };
}

// Makes the title as large as it can be without running into the author.
function titleSize(book, { width, height }) {
  const authorLength = lastName(book).length * 8;
  const room = height - 44 - authorLength;
  const letterWidth = NARROW_STYLES.includes(book.style) ? 0.43 : 0.57;
  const lines = book.title.length > LONG_TITLE ? 2 : 1;
  const byLength = (room * lines) / (book.title.length * letterWidth);
  const byWidth = (width - 14) / (lines * 1.15);
  return Math.max(13, Math.floor(Math.min(byLength, byWidth, 34)));
}

function lastName(book) {
  return book.author.split(" ").pop();
}

function createSpine(book, tag = "button") {
  const size = spineSize(book);
  const spine = element(
    tag,
    tag === "button"
      ? { type: "button", className: "spine" }
      : { className: "spine" },
    element("span", { className: "spine-title", textContent: book.title }),
    element("span", { className: "spine-author", textContent: lastName(book) }),
  );
  spine.classList.toggle("is-long", book.title.length > LONG_TITLE);
  spine.style.width = `${size.width}px`;
  spine.style.height = `${size.height}px`;
  spine.style.setProperty("--title-size", `${titleSize(book, size)}px`);

  return spine;
}

function createCover(book, tag = "button") {
  const cover = element(
    tag,
    tag === "button"
      ? { type: "button", className: "cover" }
      : { className: "cover" },
  );
  const words = [
    element("span", { className: "cover-title", textContent: book.title }),
    element("span", { className: "cover-author", textContent: book.author }),
  ];
  if (!book.cover) {
    cover.append(...words);
    return cover;
  }
  // If the picture can't load, show the title and author instead.
  const image = element("img", { src: book.cover, alt: "" });
  cover.classList.add("has-photo");
  image.addEventListener("error", () => {
    cover.classList.remove("has-photo");
    cover.replaceChildren(...words);
  });
  cover.append(image);
  return cover;
}

// A friend's books can be looked at but not opened, so these aren't buttons.
export function createStaticSpine(book) {
  return element(
    "li",
    { className: `book style-${book.style}` },
    createSpine(book, "div"),
  );
}

export function createBookDisplay(book) {
  return element(
    "div",
    { className: `display style-${book.style}` },
    createCover(book, "div"),
  );
}

export function createAvatar(person) {
  const avatar = element("span", {
    className: "avatar",
    textContent: person.initials,
    attributes: { "aria-hidden": "true" },
  });
  avatar.style.background = person.color;
  avatar.style.color = person.ink;
  return avatar;
}

// Shows which friends have the same book, above its spine.
function createFaces(friends) {
  const names = friends.map((friend) => friend.name).join(" and ");
  const verb = friends.length === 1 ? "has" : "have";
  return element(
    "span",
    {
      className: "faces",
      title: `${names} ${verb} this book too`,
      attributes: {
        role: "img",
        "aria-label": `${names} ${verb} this book too`,
      },
    },
    ...friends.map(createAvatar),
  );
}

export function createStarRow(rating) {
  const row = element("div", {
    className: "star-row",
    attributes: { role: "img", "aria-label": `${rating} out of 5 stars` },
  });
  [1, 2, 3, 4, 5].forEach((number) => {
    const star = starIcon();
    star.classList.toggle("is-filled", number <= rating);
    row.append(star);
  });
  return row;
}

function createBook(book, { isOpen, view, friendsWith, onToggle }) {
  const faceOut = isOpen || view === "covers";
  const button = faceOut ? createCover(book) : createSpine(book);
  const friends = friendsWith(book.title);
  const byline = book.author ? ` by ${book.author}` : "";
  const stars = book.rating ? `, ${book.rating} out of 5 stars` : "";
  button.setAttribute("aria-label", `${book.title}${byline}${stars}`);
  button.setAttribute("aria-expanded", String(isOpen));
  button.dataset.book = book.id;
  button.addEventListener("click", () => onToggle(book.id));

  const item = element(
    "li",
    { className: `book style-${book.style}` },
    !faceOut && friends.length > 0 && createFaces(friends),
    button,
  );
  item.classList.toggle("is-open", isOpen);
  item.style.viewTransitionName = `item-${book.id}`;
  return item;
}

function createStars(book, onRate) {
  const group = element("div", {
    className: "stars",
    attributes: { role: "group", "aria-label": "Your rating" },
  });
  [1, 2, 3, 4, 5].forEach((number) => {
    const star = element(
      "button",
      {
        type: "button",
        dataset: { star: number },
        attributes: {
          "aria-label": number === 1 ? "1 star" : `${number} stars`,
          "aria-pressed": String(number === book.rating),
        },
      },
      starIcon(),
    );
    star.classList.toggle("is-filled", number <= book.rating);
    star.addEventListener("click", () => onRate(book, number));
    group.append(star);
  });
  return group;
}

function createStatusSelect(book, onMove) {
  const select = element("select", {
    id: "move-book",
    attributes: { "aria-label": "Shelf" },
  });
  Object.entries(STATUSES).forEach(([value, label]) =>
    select.add(new Option(label, value, false, value === book.status)),
  );
  select.addEventListener("change", () => onMove(book, select.value));
  return select;
}

function createProgress(book, onProgress) {
  const output = element("output", { textContent: `${book.progress}%` });
  const slider = element("input", {
    type: "range",
    min: 0,
    max: 100,
    step: 5,
    value: book.progress,
  });
  slider.addEventListener("input", () => {
    output.textContent = `${slider.value}%`;
    onProgress(book, Number(slider.value));
  });
  return element(
    "label",
    { className: "progress" },
    "Progress",
    slider,
    output,
  );
}

function createReview(book, handlers) {
  const review = element("textarea", {
    id: "review",
    rows: 3,
    maxLength: 2000,
    value: book.review,
    placeholder: "What do you want to remember?",
  });
  const deleteButton = element("button", {
    type: "button",
    className: "text-button",
    textContent: "Delete review",
    hidden: !book.review,
  });
  review.addEventListener("input", () => {
    deleteButton.hidden = !review.value;
    handlers.onReview(book, review.value);
  });
  deleteButton.addEventListener("click", () =>
    handlers.onDeleteReview(book, review.value),
  );
  return { review, deleteButton };
}

function createDetails(book, handlers) {
  const { review, deleteButton } = createReview(book, handlers);
  const edit = element("button", {
    type: "button",
    className: "text-button",
    textContent: "Edit book",
  });
  edit.addEventListener("click", () => handlers.onEdit(book.id));
  const remove = element("button", {
    type: "button",
    className: "text-button",
    textContent: "Remove book",
  });
  remove.addEventListener("click", () => handlers.onRemove(book));
  const close = element(
    "button",
    {
      type: "button",
      className: "icon-button",
      attributes: { "aria-label": "Close details" },
    },
    closeIcon(),
  );
  close.addEventListener("click", () => handlers.onToggle(book.id));
  const favorite = element(
    "button",
    {
      type: "button",
      className: "favorite",
      dataset: { favorite: "" },
      attributes: { "aria-pressed": String(book.favorite) },
    },
    ribbonIcon(),
    "Favorite",
  );
  favorite.addEventListener("click", () => handlers.onFavorite(book));

  return element(
    "div",
    {
      className: "details",
      attributes: { role: "group", "aria-label": `Notes on ${book.title}` },
    },
    element(
      "div",
      { className: "details-head" },
      element(
        "div",
        {},
        element("h3", { textContent: book.title }),
        element("p", { textContent: book.author || "Author not added" }),
      ),
      favorite,
      close,
    ),
    element(
      "div",
      { className: "details-row" },
      createStars(book, handlers.onRate),
      createStatusSelect(book, handlers.onMove),
    ),
    book.status === "reading" && createProgress(book, handlers.onProgress),
    element("label", { htmlFor: "review", textContent: "Your review" }),
    review,
    element(
      "div",
      { className: "details-actions" },
      edit,
      deleteButton,
      remove,
    ),
  );
}

function emptyMessage(shelf) {
  return shelf.total
    ? "No books on this shelf match."
    : "Nothing here yet. Add a book, or move one to this shelf.";
}

function createShelf(shelf, state, handlers) {
  const openBook = shelf.books.find((book) => book.id === state.openId);
  const row = element("ul", { className: "book-row" });
  shelf.books.forEach((book) => {
    const isOpen = book === openBook;
    const item = createBook(book, { ...state, isOpen, ...handlers });
    if (isOpen && state.isWide) item.append(createDetails(book, handlers));
    row.append(item);
  });

  const decoration =
    state.decorations &&
    !openBook &&
    element("img", {
      className: "decoration",
      src: `images/${DECORATIONS[shelf.status]}.svg`,
      alt: "",
    });
  const count = shelf.total === 1 ? "1 book" : `${shelf.total} books`;

  return element(
    "section",
    {
      className: "shelf",
      attributes: { "aria-labelledby": `shelf-${shelf.status}` },
    },
    element(
      "div",
      { className: "shelf-label" },
      element("h2", {
        id: `shelf-${shelf.status}`,
        textContent: shelf.label,
      }),
      element("p", { textContent: count }),
    ),
    element(
      "div",
      { className: "shelf-wall" },
      shelf.books.length
        ? row
        : element("p", {
            className: "empty",
            textContent: emptyMessage(shelf),
          }),
      decoration,
    ),
    openBook && !state.isWide && createDetails(openBook, handlers),
  );
}

export function renderShelves(container, shelves, state, handlers) {
  // Rebuilding a row resets its scroll position, so remember and restore it.
  const scrolled = [...container.querySelectorAll(".shelf-wall")].map(
    (wall) => wall.scrollLeft,
  );
  container.replaceChildren(
    ...shelves.map((shelf) => createShelf(shelf, state, handlers)),
  );
  container.querySelectorAll(".shelf-wall").forEach((wall, index) => {
    wall.scrollLeft = scrolled[index] ?? 0;
  });
}

export function renderFavorites(container, books, onOpen) {
  container.hidden = books.length === 0;
  container.querySelector(".favorites-row").replaceChildren(
    ...books.map((book) => {
      const cover = createCover(book);
      cover.setAttribute("aria-label", `Open ${book.title}`);
      cover.addEventListener("click", () => onOpen(book.id));
      return element(
        "div",
        { className: `display style-${book.style}` },
        cover,
        ribbonIcon(),
      );
    }),
  );
}

export function renderSummary(node, { total, reading, finished }) {
  const books = total === 1 ? "1 book" : `${total} books`;
  node.textContent = `${books}, ${finished} finished, ${reading} in progress`;
}

export function renderResults(list, results, onChoose) {
  list.replaceChildren(
    ...results.map((result) => {
      const choose = element("button", {
        type: "button",
        className: "button-quiet",
        textContent: "Use this",
        attributes: { "aria-label": `Use ${result.title}` },
      });
      choose.addEventListener("click", () => onChoose(result));
      const byline = [result.author, result.year].filter(Boolean).join(", ");
      return element(
        "li",
        {},
        result.thumbnail
          ? element("img", { src: result.thumbnail, alt: "", loading: "lazy" })
          : element("span", { className: "no-cover" }),
        element(
          "div",
          {},
          element("p", {
            className: "result-title",
            textContent: result.title,
          }),
          element("p", { textContent: byline }),
        ),
        choose,
      );
    }),
  );
}
