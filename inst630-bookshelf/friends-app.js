// AI annotation: written by Claude (Anthropic) in December 2026 at Saja Lutfi's
// direction, from her proposal, Figma mockup and design references. See README.md.

// Friends controller: connects the Friends pages to the friends model and view.

import * as friends from "./friends.js";
import { addBook, hasBook } from "./model.js";
import { renderFeed, renderPeople, renderProfile } from "./friends-view.js";

const byId = (id) => document.getElementById(id);

let query = "";
let followingOnly = true;
let openPostId = null;
let profileId = null;
let sendMessage = () => {};

const handlers = {
  hasBook,
  onFollow(person) {
    friends.toggleFollow(person.id);
    redraw(`[data-follow="${person.id}"]`);
    sendMessage(
      person.isFollowed
        ? `You unfollowed ${person.name}.`
        : `You’re following ${person.name}.`,
    );
  },
  onLike(post) {
    friends.toggleLike(post.id);
    redraw(`[data-like="${post.id}"]`);
  },
  onToggleComments(post) {
    openPostId = openPostId === post.id ? null : post.id;
    redraw(`[data-toggle-comments="${post.id}"]`);
  },
  onComment(post, text) {
    friends.addComment(post.id, text);
    redraw(`[data-comment="${post.id}"]`);
    sendMessage("Comment posted.");
  },
  onDeleteComment(post, index) {
    friends.deleteComment(post.id, index);
    redraw(`[data-comment="${post.id}"]`);
    sendMessage("Comment deleted.");
  },
  onWant(book) {
    const { id, favorite, ...details } = book;
    addBook({ ...details, status: "want", rating: 0 });
    redraw("h1");
    sendMessage(`${book.title} added to Want to Read.`);
  },
};

// Redraws the current page, then puts focus back where it was.
function redraw(focus) {
  if (profileId) showProfile(profileId);
  else showFriends();
  byId(profileId ? "page-profile" : "page-friends")
    .querySelector(focus)
    ?.focus({ preventScroll: true });
}

export function showFriends() {
  profileId = null;
  const count = friends.getFollowingCount();
  byId("friends-summary").textContent =
    `Following ${count} ${count === 1 ? "person" : "people"}`;
  document.querySelectorAll("[data-feed]").forEach((button) => {
    const isCurrent = (button.dataset.feed === "following") === followingOnly;
    button.setAttribute("aria-pressed", String(isCurrent));
  });
  const feed = friends.getFeed({ followingOnly });
  renderFeed(byId("feed"), feed, { openPostId }, handlers);
  renderPeople(byId("people"), friends.getPeople(query), handlers);
}

// Returns false when nobody has this id, so the app can show Friends instead.
export function showProfile(id) {
  const profile = friends.getProfile(id);
  if (!profile) return false;
  profileId = id;
  renderProfile(byId("page-profile"), profile, { openPostId }, handlers);
  return true;
}

export function setUpFriendsPages({ onMessage }) {
  sendMessage = onMessage;
  byId("people-search").addEventListener("input", (event) => {
    query = event.target.value;
    renderPeople(byId("people"), friends.getPeople(query), handlers);
  });
  document.querySelectorAll("[data-feed]").forEach((button) =>
    button.addEventListener("click", () => {
      followingOnly = button.dataset.feed === "following";
      showFriends();
    }),
  );
}
