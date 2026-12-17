# Shelf Notes

A visual bookshelf for keeping track of what you want to read, are reading, and have finished, and for remembering what you thought. Final project for INST 630, Fall 2026, by Saja Lutfi.

- **Live site:** https://slutfi-cpu.github.io/inst630-bookshelf/
- **Code:** https://github.com/slutfi-cpu/slutfi-cpu.github.io/tree/main/inst630-bookshelf

## Features

- **Shelves by reading status.** Changing a book's status moves it to that shelf.
- **Book details.** Click a spine to turn the book face out, then rate it, review it, and track your progress.
- **Favorites.** Mark a book as a favorite to display its cover at the top.
- **Add, edit, and remove books.** Find a book through Open Library or type it in, and upload a cover if you like. Removing a book or deleting a review can be undone.
- **Search and filter** by title, author, or rating.
- **Customize** the shelf color, show spines or covers, and turn decorations on or off.
- **Friends.** Follow sample readers, like and comment on their ratings, visit their shelves, and add their books to yours. Faces above your books show which friends have them too.
- **Saved in the browser** with `localStorage`.

## Run it

1. Open this folder in VS Code.
2. Right-click `index.html` and choose **Open with Live Server**.

Opening `index.html` by double-clicking won't work, because browsers block JavaScript modules and `fetch` on local files.

## How the code is organized

The code follows model-view-controller.

| File                              | Part       | What it does                                      |
| --------------------------------- | ---------- | ------------------------------------------------- |
| `js/model.js`                     | Model      | Books and settings, and saving them               |
| `js/friends.js`                   | Model      | Sample friends, and your follows, likes, comments |
| `js/view.js`                      | View       | Shelves, books, and book details                  |
| `js/friends-view.js`              | View       | Friends feed and friends' shelves                 |
| `js/app.js`                       | Controller | Connects the bookshelf page to the model and view |
| `js/friends-app.js`               | Controller | Connects the Friends pages to the model and view  |
| `js/dialog.js`                    | Controller | The Add and Edit dialog                           |
| `js/api.js`                       | Data       | Open Library search                               |
| `data/books.json`, `friends.json` | Data       | Starting books, and the sample friends            |

## Known limits

- Books, likes, and comments are saved in one browser and don't sync between devices.
- The friends are made-up sample readers. Real accounts would need a server.
- Most covers load from Open Library, so they need an internet connection. Without one, books show their title and author.

## Credits

- **Book search and covers:** [Open Library](https://openlibrary.org/developers/api). Each cover belongs to its publisher. The Rabbit Moon cover is stored in `images`.
- **Fonts:** Marcellus, Instrument Sans, Big Shoulders Display, and Newsreader, under the SIL Open Font License.
- **Mug, plant, and vase illustrations:** from my Shelf Notes Figma mockup.
- **Design inspiration:** The Personal Curation (JZA), Time & Space Book Corner, Otium, and other bookshelf designs saved on Pinterest.

## AI acknowledgment

Claude (Anthropic) wrote the HTML, CSS, and JavaScript in this version, designed the logo and the redesigned Figma screens, wrote the sample friends and their reviews, ran the tests, and drafted this README, in December 2026. I directed the work: I chose the project idea, features, design direction, and books, and supplied the original Figma mockup and checkpoint app. Each code file starts with an AI annotation.
