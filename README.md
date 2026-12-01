# Library Management System

A full-stack library management system built with React and NestJS.

## Week 5 Assignment Verification

Week 5 adds the transactional core to the NestJS API in `api/`: borrow requests with a status lifecycle, study-space bookings with a server-side conflict check, fines calculated on the server, and librarian-only management routes. Every file in the table below is a direct link.

```
library-management-system/
├── README.md
├── client/                                  <- unchanged this week
└── api/
    ├── prisma/
    │   ├── schema.prisma                    <- adds BorrowStatus, BookingStatus, BorrowRequest, Space, Booking
    │   ├── seed.ts                          <- now also seeds 3 study spaces
    │   └── migrations/                      <- add_borrow_and_booking
    └── src/
        ├── borrow-requests/
        │   ├── borrow-requests.controller.ts <- POST, GET (librarian), PATCH (librarian)
        │   ├── borrow-requests.service.ts    <- create, findAll, updateStatus (transactions)
        │   ├── borrow-requests.module.ts
        │   ├── fine-calculator.ts            <- pure calculateFine(dueDate, returnDate, ratePerDay)
        │   ├── fine-calculator.spec.ts       <- 4 passing Jest tests
        │   └── dto/
        │       ├── create-borrow-request.dto.ts
        │       └── update-borrow-request.dto.ts
        └── bookings/
            ├── bookings.controller.ts        <- POST, GET (librarian)
            ├── bookings.service.ts           <- conflict check with findFirst
            ├── bookings.module.ts
            └── dto/
                └── create-booking.dto.ts
```

| #   | What the file must contain                                                                                  | File                                                                                                                                                                  |
| --- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `BorrowStatus` and `BookingStatus` enums plus `BorrowRequest`, `Space` and `Booking` models, migrated       | [schema.prisma](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/prisma/schema.prisma)                                                 |
| 2   | POST creates a request; PATCH (librarian-only) updates status                                               | [borrow-requests.controller.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/borrow-requests/borrow-requests.controller.ts)   |
| 3   | Status transitions, stock updates in `$transaction`, `fineAmount` computed when returned                    | [borrow-requests.service.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/borrow-requests/borrow-requests.service.ts)         |
| 4   | Module wiring (imports `PrismaModule`)                                                                      | [borrow-requests.module.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/borrow-requests/borrow-requests.module.ts)           |
| 5   | Create DTO accepts only `bookId`                                                                            | [create-borrow-request.dto.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/borrow-requests/dto/create-borrow-request.dto.ts) |
| 6   | Pure, typed `calculateFine(dueDate, returnDate, ratePerDay)`                                                | [fine-calculator.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/borrow-requests/fine-calculator.ts)                         |
| 7   | Jest tests for on-time and late returns                                                                     | [fine-calculator.spec.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/borrow-requests/fine-calculator.spec.ts)               |
| 8   | POST runs a `findFirst` conflict check and throws `ConflictException` on overlap                            | [bookings.service.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/bookings/bookings.service.ts)                               |
| 9   | Bookings controller and module                                                                              | [bookings.controller.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/bookings/bookings.controller.ts)                         |
| 10  | Booking DTO validates `spaceId`, `date` (`YYYY-MM-DD`), `startTime` and `endTime` (`HH:MM`)                 | [create-booking.dto.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/bookings/dto/create-booking.dto.ts)                       |

### How to verify

1. From `api/`, run `npx prisma db seed` (safe to repeat), then `npm run start:dev`. Run `npx jest` in a second terminal: 1 suite, 4 tests pass.
2. Log in as a patron (register one first if needed). `POST /borrow-requests` with `{"bookId": 1}` returns 201, status `REQUESTED`, `fineAmount` 0. A missing token gives 401, an unknown book 404, a non-integer `bookId` 400.
3. As the same patron, `PATCH /borrow-requests/:id` with `{"status": "APPROVED"}` returns 403.
4. Log in as the librarian (credentials are in `api/.env`). PATCH the request to `APPROVED`, then `BORROWED`: `dueDate` is set 14 days ahead and the book's `availableCopies` drops by 1. PATCH to `RETURNED`: `returnDate` and `fineAmount` are set and `availableCopies` is restored. PATCH to `RETURNED` again returns 400.
5. `POST /bookings` with `{"spaceId": 1, "date": "<a future date>", "startTime": "10:00", "endTime": "11:00"}` returns 201. Repeating it, or sending `10:30` to `11:30`, returns 409. `11:00` to `12:00` returns 201 (back-to-back is allowed).
6. Validation: start after end gives 400, `2026-02-31` gives 400, a past date gives 400, `spaceId` 99 gives 404.
7. `GET /borrow-requests` and `GET /bookings` return 200 with the librarian token, 403 with a patron token and 401 with none.

### Notes

- Routes use `/borrow-requests` and `/bookings`, with `@Roles('LIBRARIAN')` on the librarian-only methods, instead of separate `/admin/...` paths. The URL names the resource and the guards decide who may use it, as in `BooksController`.
- The client sends only `bookId`. The server copies `bookTitle` and `bookAuthor` from the `Book` row and takes `userId` from the JWT, so none of them can be forged. Status, dates and `fineAmount` are server-controlled.
- `dueDate` is set when a request becomes `BORROWED` (now plus 14 days), not at approval, so the loan period starts when the patron has the book.
- Status changes follow an allowed-transitions map. `BORROWED` and `RETURNED` run inside `$transaction`: the status change is claimed first with a conditional `updateMany`, then stock changes, so a double click cannot take two copies and a failure rolls everything back.
- Late-fine math is covered by the unit tests. The API checks above only exercise the on-time return, because the API cannot create a past `dueDate`.
- The booking conflict check (`findFirst` then `create`) is not atomic, so two simultaneous requests for the same slot could both pass. A database exclusion constraint would close that gap.
- A booking for an earlier time today is not rejected, and the past-date check uses the UTC date, so it can wrongly allow yesterday's date between 00:00 and 03:00 in Nairobi.
- The three Nest-generated spec stubs were removed because they could not run under this Jest setup. Broader tests are planned for Week 6.

## Week 4 Assignment Verification

Week 4 adds the state layer to the React app in `client/`: a reading list saved in `localStorage`, Login and Register pages, a protected route, and a study-space booking form. The app talks to the Week 2 API (`api/`) and needs it running. Every file in the table below is a direct link.

```
library-management-system/
├── README.md
├── api/                               <- Week 1-2 backend (unchanged)
└── client/
    └── src/
        ├── App.jsx                    <- wraps routes in AuthProvider and ReadingListProvider; adds 4 routes
        ├── context/
        │   ├── ReadingListContext.jsx <- reducer (ADD_BOOK, REMOVE_BOOK, CLEAR_LIST) + localStorage
        │   └── AuthContext.jsx        <- holds the JWT in state, saves it to localStorage
        ├── components/
        │   ├── Navbar.jsx             <- reading list count, Book a Space, Login/Logout
        │   ├── ProtectedRoute.jsx     <- redirects to /login when there is no token
        │   ├── BookCard.jsx           <- Week 3 file, now with an add/remove button
        │   └── SearchBar.jsx          <- Week 3 file, now with an aria-label
        └── pages/
            ├── LoginPage.jsx          <- POST /auth/login
            ├── RegisterPage.jsx       <- POST /auth/register
            ├── ReadingListPage.jsx    <- /reading-list: remove, clear, empty state
            └── SpaceBookingPage.jsx   <- /book-space: controlled booking form
```

| #   | Requirement                                                                                                             | File                                                                                                                                                                                                                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Reducer handling `ADD_BOOK`, `REMOVE_BOOK`, `CLEAR_LIST`; restored from and saved to `localStorage`                     | [ReadingListContext.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/context/ReadingListContext.jsx)                                                                                                                                                   |
| 2   | Wraps its routes in `<ReadingListProvider>`                                                                             | [App.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/App.jsx)                                                                                                                                                                                         |
| 3   | Controlled login form posting to `/auth/login`; the returned JWT is passed to `login(...)`                              | [LoginPage.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/pages/LoginPage.jsx)                                                                                                                                                                       |
| 4   | Controlled register form posting to `/auth/register` (`name`, `email`, `password`)                                      | [RegisterPage.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/pages/RegisterPage.jsx)                                                                                                                                                                 |
| 5   | The JWT is stored in `localStorage`: `login(token)` sets state, and an effect runs `localStorage.setItem("token", ...)` | [AuthContext.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/context/AuthContext.jsx) (the write), used by [LoginPage.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/pages/LoginPage.jsx)                |
| 6   | Redirects to `/login` when there is no token; otherwise renders its children                                            | [ProtectedRoute.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/components/ProtectedRoute.jsx), used in [App.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/App.jsx) for `/book-space`                   |
| 7   | Controlled form with a space dropdown and date, start time and end time inputs                                          | [SpaceBookingPage.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/pages/SpaceBookingPage.jsx)                                                                                                                                                         |
| 8   | Displays the current reading list count from `ReadingListContext`                                                       | [Navbar.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/components/Navbar.jsx)                                                                                                                                                                        |
| +   | Extra: add/remove button on each book card                                                                              | [BookCard.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/components/BookCard.jsx)                                                                                                                                                                    |
| +   | Extra: reading list page with remove, clear (with confirmation) and an empty state                                      | [ReadingListPage.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/pages/ReadingListPage.jsx)                                                                                                                                                           |
| +   | Extra: after login, the user returns to the page they were redirected from                                              | [ProtectedRoute.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/components/ProtectedRoute.jsx) (sends `from`), [LoginPage.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/pages/LoginPage.jsx) (reads it) |

### How to verify (Week 4)

Start the API and the client as in Week 3 (`cd api` then `npm run start:dev`, and `cd client` then `npm run dev`). Open `http://localhost:5173/`, then:

1. Each book card has an **Add to reading list** button. Clicking it does not open the book. The button changes to **Remove** and the nav shows **Reading List (1)**.
2. Refresh the page. The count and the **Remove** buttons are still there. DevTools, Application, Local Storage shows a `readingList` key.
3. Click **Reading List** in the nav. The saved books are listed. **Remove** drops one. **Clear list** asks for confirmation: Cancel keeps the books and OK empties the list and shows the empty message.
4. Open `/register`. A new email creates an account and lands on `/login`. Registering the same email again shows "That email is already registered." A password under 8 characters is blocked by the browser.
5. Log in with a wrong password to see "Invalid email or password." Then log in correctly: the home page opens, the nav shows **Logout**, and Local Storage has a `token` key.
6. Click **Logout**. The nav shows **Login** again and the `token` key is gone.
7. While logged out, open `/book-space` directly. It redirects to `/login`. After logging in, you land on `/book-space`, not on the home page.
8. On `/book-space`, an end time before the start time shows an error. A past date is blocked. A valid choice shows a confirmation that nothing has been saved yet.

### Notes (Week 4)

- **JWT storage.** `LoginPage.jsx` only calls `login(res.data.access_token)`. The `localStorage` write lives in `AuthContext.jsx`, in one effect that saves the token when it exists and removes it when it doesn't. Keeping the token in React state means the Navbar and `ProtectedRoute` update the moment someone logs in or out. `localStorage` is what the assignment asks for. A token there can be read by any script on the page, so the real defence is avoiding XSS.
- **Frontend protection is only a convenience.** `ProtectedRoute` hides the page. The API's `JwtAuthGuard` is the actual security boundary, because anyone can call the API directly.
- **Reading list data.** It is saved per browser in `localStorage` under `readingList`. A book is saved as a snapshot, so the reading list page shows title, author and genre but not availability, which can go stale. Duplicates are rejected inside the reducer.
- **Booking form.** The spaces in the dropdown are placeholders, and submitting does not call an API. The booking endpoint comes in Week 5. The form checks the fields, that the end time is after the start time, and that the date is not in the past.
- **Lint.** `npm run lint` still reports one deliberate warning in `SearchBar.jsx`. The context files carry one `eslint-disable` comment each for the Fast Refresh rule, because the hook belongs next to its context.
- **Stretch task not done.** Merging a guest's reading list into their account on login. Logging out keeps the reading list.

## Week 3 Assignment Verification

All Week 3 files are committed on the `main` branch, inside `client/`. Every file in the table below is a direct link. The React app talks to the Week 2 API (`api/`) and needs it running.

```
library-management-system/
├── README.md
├── api/                               <- Week 1-2 backend (unchanged)
└── client/
    ├── .env                           <- VITE_API_URL=http://localhost:3000
    ├── index.html
    ├── package.json
    ├── vite.config.js                 <- react() and tailwindcss() plugins
    └── src/
        ├── main.jsx                   <- BrowserRouter around App
        ├── App.jsx                    <- routes for / and /books/:id
        ├── index.css                  <- @import "tailwindcss"
        ├── pages/
        │   ├── HomePage.jsx           <- holds search, genreId and sort state
        │   └── BookDetail.jsx         <- useParams(), GET /books/:id
        └── components/
            ├── BookGrid.jsx           <- GET /books, skeleton/error/empty states, sorting
            ├── BookCard.jsx           <- one book, links to /books/:id
            ├── BookCardSkeleton.jsx   <- grey placeholder card shown while loading
            └── SearchBar.jsx          <- 400ms debounce, setTimeout + cleanup
```

| #   | Requirement                                                                     | File                                                                                                                                                                                                                                                                                   |
| --- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Wraps `<App />` in `<BrowserRouter>`                                            | [main.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/main.jsx)                                                                                                                                                                            |
| 2   | Defines routes for `/` and `/books/:id`                                         | [App.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/App.jsx)                                                                                                                                                                              |
| 3   | Renders BookGrid, SearchBar and a genre filter, holding the shared filter state | [HomePage.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/pages/HomePage.jsx)                                                                                                                                                              |
| 4   | Fetches `GET /books` with `genreId`/`search` params; loading, error, empty      | [BookGrid.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/components/BookGrid.jsx)                                                                                                                                                         |
| 5   | Renders one book; mapped with `key={book.id}` in BookGrid                       | [BookCard.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/components/BookCard.jsx)                                                                                                                                                         |
| 6   | Debounces input (`setTimeout` + cleanup) before calling `onSearch`              | [SearchBar.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/components/SearchBar.jsx)                                                                                                                                                       |
| 7   | Reads `id` from `useParams()` and fetches `GET /books/:id`                      | [BookDetail.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/pages/BookDetail.jsx)                                                                                                                                                          |
| 8   | Defines `VITE_API_URL` pointing at the NestJS backend                           | [.env](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/.env)                                                                                                                                                                                        |
| +   | Stretch: skeleton-loading UI instead of a plain "Loading..." message            | [BookCardSkeleton.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/components/BookCardSkeleton.jsx), used in [BookGrid.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/components/BookGrid.jsx) |
| +   | Stretch: sort control (by title or author)                                      | [HomePage.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/pages/HomePage.jsx) (the control), [BookGrid.jsx](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/client/src/components/BookGrid.jsx) (the sorting)  |

### How to verify (Week 3)

Terminal 1 (the API, see Week 2 above for its `.env` setup):

```bash
cd api
npm run start:dev
```

Terminal 2 (the client):

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173/`, then:

1. The home page lists all 16 books in a responsive grid.
2. Choosing a genre (for example Mystery) shows only that genre's books (4 for Mystery).
3. Typing in the search box filters by title or author. For example, "le guin" returns 2 books. The DevTools Network tab shows one request per pause in typing (400ms), not one per keystroke.
4. A search with no matches (for example `zzzz`) shows "No books found."
5. Clicking a card opens `/books/:id` with the full details. `/books/9999` shows "Book not found." and `/books/abc` shows "Could not load this book."
6. With the API stopped, the home page shows an error message instead of crashing.
7. Choosing "Sort by title (A-Z)" or "Sort by author (A-Z)" reorders the visible books. It works together with the search and the genre filter and doesn't send a new request.
8. With the browser's network throttled to "Slow 4G" (DevTools, Network tab), six grey pulsing placeholder cards appear while books load, instead of a plain "Loading..." line.

### Notes (Week 3)

- **API shape.** `GET /books` returns `{ data, meta }`, so BookGrid reads `res.data.data`. `GET /genres` returns a plain array.
- **Page size.** The API returns 10 books per page by default, so BookGrid asks for `limit=50` (the API's maximum) to show the whole catalog. Real pagination is not built yet.
- **Loading state.** `loading` is derived by comparing the stored result's key with the current request, not set inside the effect. A cleanup flag (`ignore`) discards responses that arrive after the search or the id has changed, so an old response can't overwrite a newer one.
- **Lint.** `npm run lint` reports one warning in SearchBar (`onSearch` is not in the effect's dependency array). This is deliberate, because the debounce pattern depends on `[query]`.
- **`client/.env` is committed on purpose.** It holds only the public API address `VITE_API_URL`, which Vite bakes into the browser bundle anyway. No secrets belong in this file. The API's `.env` stays git-ignored.
- **Stretch tasks done.** Skeleton loading (`BookCardSkeleton`, six placeholders shown while a request is in flight) and a sort control. Sorting happens in the browser, because the API has no sort parameter. It covers the whole catalog only because BookGrid fetches `limit=50`. If the catalog outgrew that, sorting would need to move to the API.
- **Changed in Week 4.** `App.jsx` gained the Week 4 routes and providers, `BookCard.jsx` gained an add/remove reading list button, and `SearchBar.jsx` gained an `aria-label`. All Week 3 requirements above are still met.

## Week 2 Assignment Verification

All Week 2 files are committed on the `main` branch, inside `api/` (plus `docs/` at the repo root). Every file in the table below is a direct link, and the full code of each one is copied under [Week 2 Files](#week-2-files) at the bottom of this README.

```
library-management-system/
├── README.md
├── docs/
│   └── postman_collection.json        <- 13 requests: Auth 3, Genres 5, Books 5
└── api/
    ├── .env.example                   <- DATABASE_URL, JWT_SECRET, SEED_LIBRARIAN_* placeholders
    ├── prisma/
    │   └── seed.ts                    <- 4 genres, 16 books, 1 LIBRARIAN (from .env)
    └── src/
        ├── main.ts                    <- ValidationPipe({ whitelist: true }), enableCors()
        ├── app.module.ts              <- ConfigModule.forRoot({ isGlobal: true })
        ├── auth/
        │   ├── auth.module.ts
        │   ├── auth.controller.ts     <- POST /auth/register, POST /auth/login
        │   ├── auth.service.ts        <- bcrypt hash and compare, JwtService.sign
        │   ├── jwt.strategy.ts
        │   ├── jwt-auth.guard.ts
        │   ├── roles.decorator.ts
        │   ├── roles.guard.ts
        │   └── dto/
        │       ├── register.dto.ts
        │       └── login.dto.ts
        ├── books/
        │   ├── books.module.ts
        │   ├── books.controller.ts    <- query params, guarded POST/PATCH/DELETE
        │   ├── books.service.ts       <- filter, search, pagination
        │   └── dto/
        │       ├── create-book.dto.ts
        │       └── update-book.dto.ts
        └── genres/
            ├── genres.module.ts
            ├── genres.controller.ts   <- guarded POST/PATCH/DELETE
            ├── genres.service.ts
            └── dto/
                ├── create-genre.dto.ts
                └── update-genre.dto.ts
```

| #   | Requirement                                                                            | File                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Full CRUD for Genre                                                                    | [genres.controller.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/genres/genres.controller.ts), [genres.service.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/genres/genres.service.ts), [genres.module.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/genres/genres.module.ts)                                                                                                                                                                                                                                                                                                                                                                                                            |
| 2   | class-validator decorators on every Book field                                         | [create-book.dto.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/books/dto/create-book.dto.ts)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 3   | `GET /books` reads `genreId`, `search`, `page`, `limit`; POST/PATCH/DELETE guarded     | [books.controller.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/books/books.controller.ts)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 4   | Filter, search and pagination (`skip`/`take`)                                          | [books.service.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/books/books.service.ts)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 5   | `POST /auth/register` and `POST /auth/login`, passwords hashed with bcrypt             | [auth.controller.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/auth/auth.controller.ts), [auth.service.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/auth/auth.service.ts), [auth.module.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/auth/auth.module.ts)                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 6   | JwtStrategy verifies tokens with `JWT_SECRET`; JwtAuthGuard extends `AuthGuard('jwt')` | [jwt.strategy.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/auth/jwt.strategy.ts), [jwt-auth.guard.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/auth/jwt-auth.guard.ts)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 7   | `@Roles()` decorator and RolesGuard checking `req.user.role`                           | [roles.decorator.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/auth/roles.decorator.ts), [roles.guard.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/auth/roles.guard.ts)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 8   | `ValidationPipe({ whitelist: true })` and `enableCors()`                               | [main.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/main.ts)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 9   | Postman collection with a request for every endpoint                                   | [postman_collection.json](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/docs/postman_collection.json)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| +   | Supporting files (DTOs and modules)                                                    | [register.dto.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/auth/dto/register.dto.ts), [login.dto.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/auth/dto/login.dto.ts), [update-book.dto.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/books/dto/update-book.dto.ts), [books.module.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/books/books.module.ts), [create-genre.dto.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/genres/dto/create-genre.dto.ts), [update-genre.dto.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/genres/dto/update-genre.dto.ts) |

### How to verify (Week 2)

```bash
cd api
npm install
cp .env.example .env     # then fill in DATABASE_URL, JWT_SECRET and the SEED_LIBRARIAN_* values
npx prisma migrate dev
npx prisma db seed       # expected: Seeded 4 genres, 16 books and 1 librarian.
npm run start:dev
```

Then, with Postman (or `curl`):

1. `POST /auth/register` with `name`, `email`, `password` (8+ chars) returns **201**. The body has no password. The role is `PATRON`, even if the body sends `"role": "LIBRARIAN"`.
2. `POST /auth/login` returns **201** with `access_token`. A wrong password and an unknown email both return **401** `Invalid credentials`.
3. `POST /books` with no token returns **401**. With a PATRON token it returns **403**. With the librarian's token it returns **201**.
4. `GET /books?genreId=1&search=le guin&page=1&limit=5` returns **200** with `{ data, meta }`, no token needed.
5. `PATCH` and `DELETE` on `/genres/:id` follow the same 401/403/200 pattern.

### Notes (Week 2)

- **Roles.** Registration can never set a role. `whitelist: true` strips it, so new accounts are always `PATRON`. The only `LIBRARIAN` is created by the seed script, using credentials from `.env`.
- **Tokens.** `POST /auth/login` issues the JWT (`{ sub, role }`, expires in 1 hour). `POST /auth/register` returns the new user (without the password hash), and the person then logs in to get a token.
- **Secrets.** `JWT_SECRET` and the librarian credentials live only in `api/.env`, which is git-ignored. The app refuses to start if `JWT_SECRET` is missing.
- **Guards.** Write routes use `@UseGuards(JwtAuthGuard, RolesGuard)` with `@Roles('LIBRARIAN')`. GET routes stay public. I also guarded the Genres write routes, which the assignment didn't require, so catalog changes follow one rule.
- **Postman.** `docs/postman_collection.json` holds placeholders only: no tokens, and `<librarian-password>` instead of the real one.

## Week 1 Assignment Verification

All required files are committed on the `main` branch, inside the `api/` folder:

```
library-management-system/
├── README.md
└── api/
    ├── .env.example                  <- DATABASE_URL placeholder
    ├── prisma/
    │   ├── schema.prisma             <- Role enum, User, Genre, Book, Review
    │   ├── seed.ts                   <- 4 genres, 16 books
    │   └── migrations/
    │       ├── 20261107155130_init
    │       └── 20261107164536_add_review
    └── src/
        └── prisma/
            ├── prisma.module.ts
            └── prisma.service.ts     <- extends PrismaClient, OnModuleInit, OnModuleDestroy
```

| Requirement                                                    | File                                                                                                                                             |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Role enum, User, Genre, Book with `genreId` @relation          | [api/prisma/schema.prisma](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/prisma/schema.prisma)                 |
| 4 genres, 16 books seeded                                      | [api/prisma/seed.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/prisma/seed.ts)                             |
| PrismaService extends PrismaClient, OnModuleInit, `$connect()` | [api/src/prisma/prisma.service.ts](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/src/prisma/prisma.service.ts) |
| `DATABASE_URL` placeholder                                     | [api/.env.example](https://raw.githubusercontent.com/Wycliffe-M/library-management-system/main/api/.env.example)                                 |
| Why Book references Genre                                      | [Schema Decisions](#schema-decisions)                                                                                                            |
| Stretch: Review model                                          | `Review` model in `schema.prisma`, with `@@unique([bookId, userId])`                                                                             |
| Stretch: Prisma vs. a document database                        | [Prisma vs. a document database](#prisma-vs-a-document-database)                                                                                 |

Migrations are also committed: `api/prisma/migrations/20261107155130_init` and `20261107164536_add_review`.

### How the seed links books to genres

The seed links each book to its genre through the `genreId` foreign key. It first upserts the genres and records each genre's `id`, keyed by slug. Each book then carries a `genreSlug` (a lookup key only, not a database field), and the seed uses it to find the right id and set `genreId` when creating the book.

### How to verify

From the repo root:

```
cd api
npm install
cp .env.example .env     # then put your own PostgreSQL credentials in DATABASE_URL
npx prisma migrate dev
npx prisma db seed
```

Expected seed output (Week 2 seed also creates the librarian, see Week 2 above):

```
Seeded 4 genres, 16 books and 1 librarian.
```

## Setup (API)

For Week 2 code, also set `JWT_SECRET` and the `SEED_LIBRARIAN_*` values in `.env` (see Week 2 above).

1. `cd api`
2. `npm install`
3. Copy `.env.example` to `.env` and put your own PostgreSQL credentials in `DATABASE_URL`
4. `npx prisma migrate dev`
5. `npx prisma db seed`
6. `npm run start:dev`

## Schema Decisions

### Why Book references Genre instead of embedding it

Each `Book` stores a `genreId` foreign key that points to a row in the `Genre` table, rather than carrying its own copy of the genre's name and slug.

- **One source of truth.** A genre's name lives in exactly one row. Renaming "Science Fiction" is a single update, and every book reflects it. If each book embedded its own copy, I would have to find and edit every book, and a missed one would leave inconsistent data.
- **No typos or duplicates.** Books can only point to a genre that exists, because the database enforces the foreign key. Embedded text could end up as "Sci-Fi", "SciFi" and "Science Fiction" on different books.
- **Easy queries.** Listing all books in a genre is a simple filter on `genreId`, and listing all genres is a simple read of the `Genre` table.
- **A natural fit for relational data.** Genres are shared by many books, and PostgreSQL is built to express this kind of one-to-many relationship.

### Other decisions

- **`Role` enum (`PATRON`, `LIBRARIAN`).** A user's role can only be one of these two values, so invalid roles are rejected by the database.
- **`totalCopies` and `availableCopies`.** Separate fields let the system track how many copies exist and how many can currently be borrowed.
- **Unique fields.** `isbn` on `Book`, `email` on `User`, and `name` and `slug` on `Genre` are unique, to prevent duplicate records.
- **`Review` model.** Links `Book` and `User`. `@@unique([bookId, userId])` limits each user to one review per book, and `comment` is optional.

### Prisma vs. a document database

One difference I noticed while modeling:

In MongoDB I would probably have stored a book's reviews as an array inside the book document. In Prisma, a `Review` is its own table with `bookId` and `userId` foreign keys, and `Book.reviews` and `User.reviews` are only the "other side" of the relation. The relation is declared in the schema and the database enforces it, whereas in MongoDB that link would be a convention my code had to keep consistent.

## Assignment Files

### api/prisma/schema.prisma

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/prisma/schema.prisma)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  PATRON
  LIBRARIAN
}

model User {
  id        Int      @id @default(autoincrement())
  name      String
  email     String   @unique
  password  String
  role      Role     @default(PATRON)
  createdAt DateTime @default(now())
  reviews   Review[]
}

model Genre {
  id    Int    @id @default(autoincrement())
  name  String @unique
  slug  String @unique
  books Book[]
}

model Book {
  id              Int    @id @default(autoincrement())
  title           String
  author          String
  isbn            String @unique
  totalCopies     Int    @default(1)
  availableCopies Int    @default(1)
  genreId         Int
  genre           Genre  @relation(fields: [genreId], references: [id])
  reviews         Review[]
}

model Review {
  id        Int      @id @default(autoincrement())
  rating    Int
  comment   String?
  createdAt DateTime @default(now())
  bookId    Int
  userId    Int
  book      Book     @relation(fields: [bookId], references: [id])
  user      User     @relation(fields: [userId], references: [id])

  @@unique([bookId, userId])
}
```

### api/prisma/seed.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/prisma/seed.ts)

```ts
import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

const genres = [
  { name: "Fantasy", slug: "fantasy" },
  { name: "Science Fiction", slug: "science-fiction" },
  { name: "Mystery", slug: "mystery" },
  { name: "Non-Fiction", slug: "non-fiction" },
];

const books = [
  {
    title: "The Hobbit",
    author: "J.R.R. Tolkien",
    isbn: "9780547928227",
    genreSlug: "fantasy",
    copies: 4,
  },
  {
    title: "A Wizard of Earthsea",
    author: "Ursula K. Le Guin",
    isbn: "9780547773742",
    genreSlug: "fantasy",
    copies: 3,
  },
  {
    title: "The Name of the Wind",
    author: "Patrick Rothfuss",
    isbn: "9780756404741",
    genreSlug: "fantasy",
    copies: 2,
  },
  {
    title: "Dune",
    author: "Frank Herbert",
    isbn: "9780441172719",
    genreSlug: "science-fiction",
    copies: 5,
  },
  {
    title: "Neuromancer",
    author: "William Gibson",
    isbn: "9780441569595",
    genreSlug: "science-fiction",
    copies: 2,
  },
  {
    title: "The Left Hand of Darkness",
    author: "Ursula K. Le Guin",
    isbn: "9780441478125",
    genreSlug: "science-fiction",
    copies: 3,
  },
  {
    title: "Foundation",
    author: "Isaac Asimov",
    isbn: "9780553293357",
    genreSlug: "science-fiction",
    copies: 4,
  },
  {
    title: "Murder on the Orient Express",
    author: "Agatha Christie",
    isbn: "9780062693662",
    genreSlug: "mystery",
    copies: 3,
  },
  {
    title: "The Hound of the Baskervilles",
    author: "Arthur Conan Doyle",
    isbn: "9780486282145",
    genreSlug: "mystery",
    copies: 2,
  },
  {
    title: "Gone Girl",
    author: "Gillian Flynn",
    isbn: "9780307588371",
    genreSlug: "mystery",
    copies: 3,
  },
  {
    title: "The Big Sleep",
    author: "Raymond Chandler",
    isbn: "9780394758282",
    genreSlug: "mystery",
    copies: 2,
  },
  {
    title: "Sapiens",
    author: "Yuval Noah Harari",
    isbn: "9780062316110",
    genreSlug: "non-fiction",
    copies: 4,
  },
  {
    title: "Educated",
    author: "Tara Westover",
    isbn: "9780399590504",
    genreSlug: "non-fiction",
    copies: 3,
  },
  {
    title: "Atomic Habits",
    author: "James Clear",
    isbn: "9780735211292",
    genreSlug: "non-fiction",
    copies: 5,
  },
  {
    title: "The Pragmatic Programmer",
    author: "Andrew Hunt",
    isbn: "9780135957059",
    genreSlug: "non-fiction",
    copies: 2,
  },
  {
    title: "Clean Code",
    author: "Robert C. Martin",
    isbn: "9780132350884",
    genreSlug: "non-fiction",
    copies: 3,
  },
];

async function main() {
  // Create each genre (or reuse it if it already exists), and remember its id
  const genreIds: Record<string, number> = {};
  for (const g of genres) {
    const genre = await prisma.genre.upsert({
      where: { slug: g.slug },
      update: {},
      create: g,
    });
    genreIds[g.slug] = genre.id;
  }

  // Create each book, linked to its genre by genreId
  for (const b of books) {
    await prisma.book.upsert({
      where: { isbn: b.isbn },
      update: {},
      create: {
        title: b.title,
        author: b.author,
        isbn: b.isbn,
        totalCopies: b.copies,
        availableCopies: b.copies,
        genreId: genreIds[b.genreSlug],
      },
    });
  }

  // Seed one LIBRARIAN account. Credentials come from .env, never from code.
  const email = process.env.SEED_LIBRARIAN_EMAIL;
  const password = process.env.SEED_LIBRARIAN_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "SEED_LIBRARIAN_EMAIL and SEED_LIBRARIAN_PASSWORD must be set in api/.env",
    );
  }

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: "Librarian",
      email,
      password: await bcrypt.hash(password, 10),
      role: "LIBRARIAN",
    },
  });

  console.log(
    `Seeded ${genres.length} genres, ${books.length} books and 1 librarian.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

### api/src/prisma/prisma.service.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/prisma/prisma.service.ts)

```ts
import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

### api/.env.example

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/.env.example)

```
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/library"
JWT_SECRET="change-me"

SEED_LIBRARIAN_EMAIL="librarian@example.com"
SEED_LIBRARIAN_PASSWORD="change-me"
```

## Week 2 Files

The real files are on the `main` branch under `api/src/`. Each section links to the file on GitHub, followed by a copy of its code.

### api/src/main.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/main.ts)

```ts
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ValidationPipe } from "@nestjs/common";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  app.enableCors();
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
```

### api/src/app.module.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/app.module.ts)

```ts
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaModule } from "./prisma/prisma.module";
import { GenresModule } from "./genres/genres.module";
import { BooksModule } from "./books/books.module";
import { AuthModule } from "./auth/auth.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    GenresModule,
    BooksModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
```

### api/src/auth/auth.module.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/auth/auth.module.ts)

```ts
import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtModule } from "@nestjs/jwt";
import { PassportModule } from "@nestjs/passport";
import { AuthService } from "./auth.service";
import { AuthController } from "./auth.controller";
import { PrismaModule } from "../prisma/prisma.module";
import { JwtStrategy } from "./jwt.strategy";

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>("JWT_SECRET");
        if (!secret) {
          throw new Error("JWT_SECRET is not set. Add it to api/.env");
        }
        return { secret, signOptions: { expiresIn: "1h" } };
      },
    }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController],
})
export class AuthModule {}
```

### api/src/auth/auth.controller.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/auth/auth.controller.ts)

```ts
import { Body, Controller, Post } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post("login")
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }
}
```

### api/src/auth/auth.service.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/auth/auth.service.ts)

```ts
import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../prisma/prisma.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";

const SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    // Hash the plain-text password before it goes anywhere near the database
    const hashedPassword = await bcrypt.hash(dto.password, SALT_ROUNDS);

    try {
      // No role is set here: the schema default (PATRON) applies.
      // `select` is an allow-list, so the password hash is never returned.
      return await this.prisma.user.create({
        data: {
          name: dto.name,
          email: dto.email,
          password: hashedPassword,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      });
    } catch (error) {
      // P2002 = unique constraint violation (email already registered)
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException("Email already in use");
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    // 1. Find the user. We need the stored hash here, but it never leaves this method.
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    // 2. Unknown email and wrong password get the SAME error,
    //    so an attacker can't tell which emails have accounts.
    if (!user) {
      throw new UnauthorizedException("Invalid credentials");
    }

    // 3. Compare the typed password with the stored hash
    const passwordMatches = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatches) {
      throw new UnauthorizedException("Invalid credentials");
    }

    // 4. Sign the token: `sub` is the user id, plus the role for the RolesGuard.
    //    Never put the password or hash in here, because the payload is readable by anyone.
    const token = this.jwtService.sign({ sub: user.id, role: user.role });

    // 5. Return only the token
    return { access_token: token };
  }
}
```

### api/src/auth/jwt.strategy.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/auth/jwt.strategy.ts)

```ts
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    const secret = config.get<string>("JWT_SECRET");
    if (!secret) {
      throw new Error("JWT_SECRET is not set. Add it to api/.env");
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  validate(payload: { sub: number; role: string }) {
    return { userId: payload.sub, role: payload.role };
  }
}
```

### api/src/auth/jwt-auth.guard.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/auth/jwt-auth.guard.ts)

```ts
import { Injectable } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

@Injectable()
export class JwtAuthGuard extends AuthGuard("jwt") {}
```

### api/src/auth/roles.decorator.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/auth/roles.decorator.ts)

```ts
import { SetMetadata } from "@nestjs/common";

export const ROLES_KEY = "roles";
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
```

### api/src/auth/roles.guard.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/auth/roles.guard.ts)

```ts
import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "./roles.decorator";

interface AuthenticatedUser {
  role?: string;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 1. Read required roles from the route handler (or class if applied at controller level)
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // 2. If no @Roles() metadata is defined, allow access by default
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    // 3. Get the authenticated user from the HTTP request
    const request = context
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;

    // 4. Safely deny if user or user.role is missing; otherwise check membership
    if (!user?.role) {
      return false;
    }

    return requiredRoles.includes(user.role);
  }
}
```

### api/src/auth/dto/register.dto.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/auth/dto/register.dto.ts)

```ts
import {
  IsString,
  MinLength,
  IsNotEmpty,
  IsEmail,
  MaxLength,
} from "class-validator";

export class RegisterDto {
  @IsString() @IsNotEmpty() name: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) @MaxLength(72) password: string;
}
```

### api/src/auth/dto/login.dto.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/auth/dto/login.dto.ts)

```ts
import { IsString, IsNotEmpty, IsEmail } from "class-validator";

export class LoginDto {
  @IsEmail() email: string;
  @IsString() @IsNotEmpty() password: string;
}
```

### api/src/books/books.controller.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/books/books.controller.ts)

```ts
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Query,
  Param,
  ParseIntPipe,
  DefaultValuePipe,
  UseGuards,
} from "@nestjs/common";
import { BooksService } from "./books.service";
import { CreateBookDto } from "./dto/create-book.dto";
import { UpdateBookDto } from "./dto/update-book.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Roles } from "../auth/roles.decorator";

@Controller("books")
export class BooksController {
  constructor(private booksService: BooksService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("LIBRARIAN")
  create(@Body() createBookDto: CreateBookDto) {
    return this.booksService.create(createBookDto);
  }

  @Get()
  findAll(
    @Query("genreId", new ParseIntPipe({ optional: true })) genreId?: number,
    @Query("search") search?: string,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page?: number,
    @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit?: number,
  ) {
    return this.booksService.findAll(genreId, search, page, limit);
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.booksService.findOne(id);
  }

  @Patch(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("LIBRARIAN")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateBookDto: UpdateBookDto,
  ) {
    return this.booksService.update(id, updateBookDto);
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("LIBRARIAN")
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.booksService.remove(id);
  }
}
```

### api/src/books/books.service.ts

[View file](https://github.com/Wycliffe-M/library-management-system/blob/main/api/src/books/books.service.ts)

```ts
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateBookDto } from "./dto/create-book.dto";
import { UpdateBookDto } from "./dto/update-book.dto";

@Injectable()
export class BooksService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateBookDto) {
    // Check the genre exists first, so a bad genreId gives a clear 400
    const genre = await this.prisma.genre.findUnique({
      where: { id: dto.genreId },
    });
    if (!genre) {
      throw new BadRequestException(`Genre ${dto.genreId} does not exist`);
    }

    try {
      return await this.prisma.book.create({
        data: {
          title: dto.title,
          author: dto.author,
          isbn: dto.isbn,
          totalCopies: dto.totalCopies,
          availableCopies:
```
