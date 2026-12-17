// AI annotation: written by Claude (Anthropic) in December 2026 at Saja Lutfi's
// direction, from her proposal, Figma mockup and design references. See README.md.

// Friends view: the ratings feed, the list of people, and a friend's shelf.

import {
  createAvatar,
  createBookDisplay,
  createStaticSpine,
  createStarRow,
  element,
  icons,
} from "./view.js";

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

function createFollowButton(person, onFollow) {
  const button = element("button", {
    type: "button",
    className: person.isFollowed ? "button-quiet" : "button-solid",
    textContent: person.isFollowed ? "Following" : "Follow",
    dataset: { follow: person.id },
    attributes: {
      "aria-pressed": String(person.isFollowed),
      "aria-label": `Follow ${person.name}`,
    },
  });
  button.addEventListener("click", () => onFollow(person));
  return button;
}

function createPersonLink(person, note) {
  return element(
    "div",
    { className: "person" },
    createAvatar(person),
    element(
      "div",
      {},
      element("a", { href: `#friends/${person.id}`, textContent: person.name }),
      element("p", { textContent: note }),
    ),
  );
}

function createComment(post, comment, onDeleteComment) {
  const remove =
    !comment.author &&
    element("button", {
      type: "button",
      className: "text-button",
      textContent: "Delete",
      attributes: { "aria-label": `Delete your comment: ${comment.text}` },
    });
  if (remove) {
    remove.addEventListener("click", () =>
      onDeleteComment(post, comment.index),
    );
  }
  return element(
    "li",
    {},
    element("strong", { textContent: comment.author?.name ?? "You" }),
    element("p", { textContent: comment.text }),
    remove,
  );
}

function createComments(post, handlers) {
  const input = element("input", {
    type: "text",
    maxLength: 300,
    placeholder: "Add a comment",
    dataset: { comment: post.id },
    attributes: { "aria-label": `Comment on ${post.person.name}’s rating` },
  });
  const form = element(
    "form",
    { className: "comment-form" },
    input,
    element("button", {
      type: "submit",
      className: "button-solid",
      textContent: "Post",
    }),
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (text) handlers.onComment(post, text);
    else input.focus();
  });
  return element(
    "div",
    { className: "comments", id: `comments-${post.id}` },
    element(
      "ul",
      {},
      ...post.comments.map((comment) =>
        createComment(post, comment, handlers.onDeleteComment),
      ),
    ),
    form,
  );
}

function createPostActions(post, isOpen, handlers) {
  const like = element(
    "button",
    {
      type: "button",
      className: "button-quiet like",
      dataset: { like: post.id },
      attributes: {
        "aria-pressed": String(post.isLiked),
        "aria-label": `Like ${post.person.name}’s rating, ${plural(post.likes, "like")}`,
      },
    },
    icons.heart(),
    `${post.likes}`,
  );
  like.addEventListener("click", () => handlers.onLike(post));

  const comments = element(
    "button",
    {
      type: "button",
      className: "button-quiet",
      dataset: { toggleComments: post.id },
      attributes: { "aria-expanded": String(isOpen) },
    },
    post.comments.length ? plural(post.comments.length, "comment") : "Comment",
  );
  comments.addEventListener("click", () => handlers.onToggleComments(post));

  const isOwned = handlers.hasBook(post.book.title);
  const want = element("button", {
    type: "button",
    className: "button-quiet",
    textContent: isOwned ? "On your shelf" : "Want to Read",
    disabled: isOwned,
    dataset: { want: post.id },
  });
  want.addEventListener("click", () => handlers.onWant(post.book));
  return element("div", { className: "post-actions" }, like, comments, want);
}

function createPost(post, { openPostId }, handlers) {
  const isOpen = post.id === openPostId;
  return element(
    "article",
    {
      className: "post",
      attributes: {
        "aria-label": `${post.person.name} rated ${post.book.title}`,
      },
    },
    element(
      "div",
      { className: "post-main" },
      createBookDisplay(post.book),
      element(
        "div",
        { className: "post-body" },
        createPersonLink(post.person, post.person.handle),
        element("h3", { textContent: post.book.title }),
        createStarRow(post.rating),
        element("p", { className: "review", textContent: post.review }),
        createPostActions(post, isOpen, handlers),
      ),
    ),
    isOpen && createComments(post, handlers),
  );
}

function createEmpty(text) {
  return element("p", { className: "empty", textContent: text });
}

export function renderFeed(container, posts, state, handlers) {
  container.replaceChildren(
    ...(posts.length
      ? posts.map((post) => createPost(post, state, handlers))
      : [
          createEmpty("Nothing here yet. Follow someone to see their ratings."),
        ]),
  );
}

export function renderPeople(list, people, handlers) {
  list.replaceChildren(
    ...(people.length
      ? people.map((person) =>
          element(
            "li",
            {},
            createPersonLink(person, plural(person.bookCount, "book")),
            createFollowButton(person, handlers.onFollow),
          ),
        )
      : [element("li", {}, createEmpty("No one by that name."))]),
  );
}

function createProfileShelf({ label, books }) {
  return element(
    "section",
    { className: "shelf" },
    element(
      "div",
      { className: "shelf-label" },
      element("h2", { textContent: label }),
      element("p", { textContent: plural(books.length, "book") }),
    ),
    element(
      "div",
      { className: "shelf-wall" },
      element("ul", { className: "book-row" }, ...books.map(createStaticSpine)),
    ),
  );
}

export function renderProfile(container, profile, state, handlers) {
  const firstName = profile.name.split(" ")[0];
  container.replaceChildren(
    element("a", {
      className: "back",
      href: "#friends",
      textContent: "Back to Friends",
    }),
    element("h1", { textContent: `${firstName}’s Shelf`, tabIndex: -1 }),
    element(
      "div",
      { className: "profile" },
      createPersonLink(profile, profile.handle),
      element("p", { textContent: plural(profile.bookCount, "book") }),
      createFollowButton(profile, handlers.onFollow),
    ),
    element(
      "section",
      { className: "favorites" },
      element("h2", { textContent: `${firstName}’s favorites` }),
      element(
        "div",
        { className: "favorites-row" },
        ...profile.favorites.map(createBookDisplay),
      ),
    ),
    ...profile.shelves.map(createProfileShelf),
    element(
      "section",
      { className: "profile-posts" },
      element("h2", { textContent: "Ratings" }),
      ...(profile.posts.length
        ? profile.posts.map((post) => createPost(post, state, handlers))
        : [createEmpty(`${firstName} hasn’t rated a book yet.`)]),
    ),
  );
}
