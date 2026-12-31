# Secret Santa

A Christmas-themed Secret Santa web app. Members join, drop hints about what they like, and open a virtual present to find out who they are buying for. Santa runs the show.

| | |
|---|---|
| ![Login](docs/login.jpg) | ![Member home](docs/member.jpg) |
| ![Secret Santa, as Santa sees it](docs/santa.jpg) | ![Picking interests](docs/picker.jpg) |
| ![Daily Wordle](docs/wordle.jpg) | |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer. No database setup is needed.

```bash
npm install
npm run dev
```

Open http://localhost:3100 and log in as **Santa** with the password **northpole**. To try the member side at the same time, sign up in a private window.

Local data lives in `.data/`. To start fresh, stop the app and delete that folder.

## Put it online

The app needs a host (Vercel or Netlify) and a Postgres database (such as [Neon](https://neon.com)). It creates its own tables the first time it runs.

### 1. Push to GitHub

Create an empty repository on GitHub, then:

```bash
git add .
git commit -m "Secret Santa app"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
git push -u origin main
```

### 2a. Deploy on Vercel

1. In Vercel, choose **Add New > Project** and import the repository. Keep the detected settings.
2. Under **Environment Variables**, add `SANTA_PASSWORD` with a strong password of your choice.
3. Deploy. The page will say that `DATABASE_URL` is not set. That is expected.
4. In the project's **Storage** tab, add a **Neon** Postgres database and connect it to the project. This sets `DATABASE_URL` for you.
5. Redeploy from the **Deployments** tab so the app picks up the database.

### 2b. Or deploy on Netlify

1. Create a free database at [neon.com](https://neon.com) and copy its **pooled** connection string.
2. In Netlify, choose **Add new project > Import an existing project** and pick the repository. Keep the detected settings.
3. Add two environment variables: `DATABASE_URL` (the connection string) and `SANTA_PASSWORD` (a strong password of your choice).
4. Deploy. If you add the variables later, trigger a new deploy afterwards.

### 3. Start the game

Log in as `Santa` with your `SANTA_PASSWORD`, then share the site link.

### Settings

| Variable | Needed | Purpose |
|---|---|---|
| `DATABASE_URL` | When deployed | Postgres connection string. `POSTGRES_URL`, `NETLIFY_DB_URL` and `NETLIFY_DATABASE_URL` also work. |
| `SANTA_PASSWORD` | When deployed | Santa's first password. It is only read when the Santa account is created, so changing it later has no effect. Change the password inside the app instead. |

**Santa forgot the password?** Run `DELETE FROM users WHERE role = 'santa';` in your database's SQL editor, set a new `SANTA_PASSWORD`, and redeploy. Members and the draw are not affected.

## How the game works

**Members** can

- sign up themselves, or use an account Santa made for them, and change their password
- pick interests (18) and favourite colours (15) from a multi-select window; the whole app takes on a palette made from their colours, and the fairy lights and aurora outside join in
- open their gift once Santa has drawn names, then choose whether to look at that person's interests and colours
- play **Daily Wordle**: one word for everybody, six tries, and a leaderboard ranked by fewest tries, then shortest time from first guess to last. The word and the leaderboard start over every six hours (at 00:00, 06:00, 12:00 and 18:00 UTC)
- light up a small string of five bulbs by finishing quests, which raises their rank; hovering or tapping a bulb explains its quest
- chat with everyone and watch Santa's countdown; "someone is typing" never says who

**Santa** can

- add and delete members, and see their usernames and last login
- tick at least three members and draw names
- set, change or remove one countdown that everybody sees
- chat, with messages highlighted on a glowing burgundy card, and clear the whole chat for everyone

**Who sees what**

| | Members | Santa |
|---|---|---|
| Member list and last logins | No | Yes |
| Who gives to whom | Only their own person, after opening the gift | No |
| Interests and colours | Their own, and their person's | No |
| Chat and countdown | Yes | Yes |
| Games and their leaderboards | Yes | No |

Chat and leaderboards show usernames, so members do see the names of people who post or finish a game.

**The draw.** Members are shuffled into one random circle and each gives to the next. Nobody gets themselves, everybody gets exactly one gift, and no two people simply swap. Drawing again replaces the previous draw. If Santa deletes someone mid-game, the person buying for them takes over their giftee and everyone else keeps theirs. With only two people left, they give to each other.

## How it is built

| Part | Choice |
|---|---|
| App and API | Next.js, React, TypeScript |
| Database | Postgres through `pg`. Locally, PGlite (Postgres embedded in Node) |
| Styling | Plain CSS, no UI framework |
| Backdrop | [three.js](https://threejs.org) (MIT). Models are built from shapes in code, with small photo textures from [Poly Haven](https://polyhaven.com) (CC0) in `public/textures`. It loads after the page itself, once per visit |
| Live updates | The page refetches every 4 seconds, and pauses in hidden tabs. This works on serverless hosts, where websockets do not. |

```
src/
  app/page.tsx        picks the login, member or Santa screen
  app/api/            one small file per API endpoint
  components/         screens and widgets (GiftBox, Chat, Quests, ...)
  games/              one folder per game, plus the rounds and leaderboards they share
  lib/
    options.ts        interests, colours and their background hues
    rules.ts          limits such as password length and minimum draw size
    state.ts          decides what each role is allowed to see
    accounts.ts       sign up, login, passwords, deleting members
    draw.ts, cycle.ts drawing names
    session.ts        login cookies
    db.ts, schema.ts  database connection and tables
    theme.ts          turns favourite colours into a readable palette
    room/             the 3D room: outside.ts, inside.ts, lights.ts
  styles/             scene.css for the room, app.css, widgets.css and games.css for the app on the screen
tests/                tests for the draw, the colour themes and the games
```

Passwords are stored as salted scrypt hashes. Login cookies cannot be read by scripts, and the database only holds hashes of them. Repeated wrong passwords pause logins to that account for a minute.

| Command | Does |
|---|---|
| `npm run dev` | Runs the app locally with live reload |
| `npm test` | Tests the draw, the game rules, and that every colour theme stays readable |
| `npm run typecheck` | Checks types |
| `npm run build` | Makes a production build |

## Adding a game

Rounds, saved progress, timing, the home screen card, the full-screen view and the leaderboard are shared, so a new game only brings its rules and its board. No database change is needed.

1. Make a folder such as `src/games/memory/` with
   - `rules.ts`: an object of type `GameRules` that makes a round's secret, plays one move, and gives a score at the end (lower is better). It runs on the server, so players can't see the secret.
   - a board component that receives `BoardProps` and calls `move(...)`.
2. Add one line for it in each of `src/games/types.ts` (what the board receives), `src/games/rules.ts` (its rules) and `src/games/boards.ts` (title, icon, wording and board).

`src/games/types.ts` explains each part, and `src/games/wordle/` is a complete example. For a puzzle that is won on time, see `src/games/zip/`: it shares its start screen, buttons and saving with Sumbreak through `PuzzleParts.tsx` and `useSolution.ts`.

## Common changes

- **Theme:** `src/lib/theme.ts` builds the palette, and the default look is `DEFAULT` there. Styles only use its `--theme-*` colours. The fixed parts of the design (gold, spacing, corner sizes and animation timings) are listed at the top of `.app` in `src/styles/app.css`, with a note on what each colour is for.
- **Phones:** below 780px of tablet width, `Tabs.tsx` splits the page into Home and Chat. The size of the tablet on phones, upright and sideways, is set at the top of `src/styles/scene.css`. Touch-only styles are under `pointer: coarse` in the style files.
- **3D room:** `src/lib/room/` has `inside.ts` (window, desk, laptop), `props.ts` (gifts, candle, mug), `outside.ts`, `village.ts`, `firs.ts`, `sky.ts` (moon, clouds, shooting stars), `sleigh.ts` (Santa) and `sparks.ts` (golden dust). How often Santa, shooting stars, gusts and sparkles come is set by the `every` waits, in seconds, in `outside.ts` and `inside.ts`; `events.ts` keeps big moments apart. Pointer parallax is `SWAY` in `index.ts`, and the quality steps for slower devices are in `quality.ts`. The laptop screen's size is set at the top of `src/styles/scene.css`, and the 3D laptop follows it. The room shows a plain backdrop without a graphics chip, and freezes into a still picture on devices that can't keep up.
- **Words in Daily Wordle:** `src/games/wordle/words.ts` has the possible answers at the top, followed by every word accepted as a guess (from [word-list](https://github.com/sindresorhus/word-list), MIT).
- **Location card:** a tiny card lies face down on the desk, in the front right corner. Clicking it turns it over. Its text is `LOCATION` in `src/lib/room/props.ts`.
- **Interests or colours:** edit `src/lib/options.ts`. New interests also need an icon in `src/components/PickChips.tsx`.
- **Avatars (planned):** `src/components/Avatar.tsx` is the only place a picture is drawn, and it shows an initial for now. The database already has an `avatar` column that is sent to the member screens. What is left is a picker, saving the choice through `api/profile`, and drawing the image in that component.
