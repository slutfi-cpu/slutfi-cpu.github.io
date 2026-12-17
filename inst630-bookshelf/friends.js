// AI annotation: written by Claude (Anthropic) in December 2026 at Saja Lutfi's
// direction, from her proposal, Figma mockup and design references. See README.md.

// Friends model: sample readers, their ratings, and what you follow, like and
// comment on. Your own activity is saved in the browser.

import { readSaved, write } from "./model.js";

const SOCIAL_KEY = "shelf-notes-social";

let people = [];
let posts = [];
let catalog = new Map();
let social = { following: null, liked: [], comments: {} };

async function fetchJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return response.json();
}

export async function loadFriends() {
  const [friends, books] = await Promise.all([
    fetchJson("data/friends.json"),
    fetchJson("data/books.json"),
  ]);
  ({ people, posts } = friends);
  catalog = new Map(
    [...books, ...friends.books].map((book) => [book.id, book]),
  );
  social = { ...social, ...readSaved(SOCIAL_KEY) };
  social.following ??= people
    .filter((person) => person.following)
    .map((person) => person.id);
}

function save(changes) {
  social = { ...social, ...changes };
  return write(SOCIAL_KEY, social);
}

function toggle(list, id) {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

function getBooks(ids) {
  return ids.map((id) => catalog.get(id)).filter(Boolean);
}

function describe(person) {
  return {
    ...person,
    isFollowed: social.following.includes(person.id),
    bookCount: person.reading.length + person.finished.length,
  };
}

// Adds the person, the book, and your own like and comments to a post.
function describePost(post) {
  const isLiked = social.liked.includes(post.id);
  const theirs = post.comments.map(({ person, text }) => ({
    text,
    author: people.find(({ id }) => id === person),
  }));
  const yours = (social.comments[post.id] ?? []).map((text, index) => ({
    text,
    index,
    author: null,
  }));
  return {
    ...post,
    person: describe(people.find(({ id }) => id === post.person)),
    book: catalog.get(post.book),
    isLiked,
    likes: post.likes + (isLiked ? 1 : 0),
    comments: [...theirs, ...yours],
  };
}

export function getFeed({ followingOnly }) {
  return posts
    .map(describePost)
    .filter((post) => !followingOnly || post.person.isFollowed);
}

export function getPeople(query) {
  const search = query.trim().toLowerCase();
  return people
    .map(describe)
    .filter((person) =>
      `${person.name} ${person.handle}`.toLowerCase().includes(search),
    );
}

export function getFollowingCount() {
  return social.following.length;
}

export function getProfile(id) {
  const person = people.find((item) => item.id === id);
  if (!person) return null;
  return {
    ...describe(person),
    favorites: getBooks(person.favorites),
    shelves: [
      { label: "Currently Reading", books: getBooks(person.reading) },
      { label: "Finished", books: getBooks(person.finished) },
    ],
    posts: posts.filter((post) => post.person === id).map(describePost),
  };
}

// The people you follow who have a book with this title.
export function getFriendsWith(title) {
  return people
    .filter((person) => social.following.includes(person.id))
    .filter((person) =>
      getBooks([...person.reading, ...person.finished]).some(
        (book) => book.title === title,
      ),
    );
}

export function toggleFollow(id) {
  return save({ following: toggle(social.following, id) });
}

export function toggleLike(postId) {
  return save({ liked: toggle(social.liked, postId) });
}

export function addComment(postId, text) {
  const yours = social.comments[postId] ?? [];
  return save({ comments: { ...social.comments, [postId]: [...yours, text] } });
}

export function deleteComment(postId, index) {
  const yours = social.comments[postId].filter((_, item) => item !== index);
  return save({ comments: { ...social.comments, [postId]: yours } });
}
