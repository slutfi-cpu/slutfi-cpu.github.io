// AI annotation: written by Claude (Anthropic) in December 2026 at Saja Lutfi's
// direction, from her proposal, Figma mockup and design references. See README.md.

// Book search, using the free Open Library API.
// Docs: https://openlibrary.org/dev/docs/api/search

const SEARCH_URL = "https://openlibrary.org/search.json";
const COVER_URL = "https://covers.openlibrary.org/b/id";
const TIMEOUT_MS = 12000;

export async function searchBooks(query) {
  const params = new URLSearchParams({
    q: query,
    limit: 5,
    fields:
      "key,title,author_name,cover_i,first_publish_year,number_of_pages_median",
  });
  const response = await fetch(`${SEARCH_URL}?${params}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Open Library returned ${response.status}`);
  const { docs = [] } = await response.json();
  return docs.map((doc) => ({
    title: doc.title,
    author: doc.author_name?.[0] ?? "",
    year: doc.first_publish_year ?? "",
    pages: doc.number_of_pages_median ?? 0,
    cover: doc.cover_i ? `${COVER_URL}/${doc.cover_i}-L.jpg` : "",
    thumbnail: doc.cover_i ? `${COVER_URL}/${doc.cover_i}-S.jpg` : "",
  }));
}
