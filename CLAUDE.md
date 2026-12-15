# WordPlay — project notes for Claude

Lyric-writing and freestyle app for Mr. Comiskey's classes at Lane Tech (songwriting, music production, sound engineering).
Live at **wordplay.mrcomiskey.com** (Vercel). Repo: `mr-comiskey-music-ed/wordplay`. Companion app: **CueCard** (cuecard.mrcomiskey.com).

## Teaching goal

Students start writing within seconds and keep going. In freestyle, the goal is flow and fluency: keep moving, land words on the beat, and find rhymes under pressure. In written prompts, the goal is making choices under a constraint instead of staring at a blank page.
This is a **creative** app, not a drill. It should feel like play. No scores, grades, or right answers.

## Hard constraints

- **No student data, ever.** No names, no accounts, no backend, and no analytics that identify students.
- Stateless app. Settings and the random seed live in the URL so the teacher can post one link and the whole class gets the same words and prompts.
- **Students don't write in the app.** It only gives prompts; writing happens in notebooks, docs, or Soundtrap. So there's no text area, autosave, or saved work.
- Must run smoothly on school Chromebooks. Keep it lightweight: no heavy frameworks or large assets.
- Projector-friendly: big, readable text and a clean full-screen view. Mobile is a nice-to-have.
- Deploy changes after class ends, not while students are using the app.

## Modes

### 1. Word Flow (freestyle)
Random words appear on the beat for students to rhyme or freestyle over.

- **Timing:** words land on the bar, every 1, 2, or 4 bars, based on BPM (not plain seconds).
- **Difficulty is based on how hard a word is to rhyme**, not how fancy it sounds:
  - Easy: short, common words with lots of rhymes (cat, day, light)
  - Medium: two syllables, fewer rhymes (money, pressure)
  - Hard: multisyllabic or rare rhymes (orange, situation)
- **Filters:** syllable count (1–4), and rhyme mode (words drawn from one rhyme family).
- **Round timer.**
- **Toggleable options** (each can be switched on or off):
  - Next-word preview (small text under the current word)
  - Rhyme chain (each word rhymes with the last, switching families every few words)
  - Theme packs (food, Chicago, school, sports, etc.)
  - Lifeline (button shows three rhymes for the current word; default on for Easy, off for Hard)
  - Battle view (split screen, two students alternate with their own words)
  - Fill-in-the-blank (a line with a blank plus a rhyme target)

### 2. Lyric Prompt (written)
A prompt on screen (projector or Chromebook) with an optional timer and beat. Students write somewhere else. Many prompt types come from Mr. Comiskey's existing lyric prompt slide deck.

- **Length:** choose 8, 12, or 16 bars.
- **"Copy prompt"** button so the prompt can be pasted into Classroom or a doc.
- A **Rhyme Board** can sit alongside any prompt (see below).
- **Save as image** (PNG) of the current prompt or Rhyme Board, so students can keep it or the teacher can drop it into slides. Generate the image in the browser; no uploads.

**Prompt types** (each one can be drawn at random or picked by the teacher):

- **Starters**
  - Starter line ("Finish this verse starting from: The bus was late again...")
  - Sentence stems that begin each line (e.g., "I'm from...", "I hope...", "I'm thankful for...")
  - End words: 8 given line-ending words in rhyming pairs (e.g., shelf/self, pen/again), generated from the word bank's rhyme families
  - Acrostic: a random 5+ letter word written down the page, one letter per line
  - Fill-in templates with blanks (Mad Libs style, e.g., "____ is what we eat / ____ is where we're from")
  - Every other line: given original lines alternate with blank lines the student fills in. **Don't ship real song lyrics** in the app; use original lines, or let the teacher paste their own.
- **Collisions**
  - Noun collision: two unlikely nouns become a title ("Truck Ballerina," "Pumpkin Moon")
  - Noun + verb: random nouns and verbs combined into lines (no rhyme required)
  - Must-use words: three random words from the word bank
  - Word drop: each couplet must use a word from Word Flow (links the two modes)
- **Technique challenges**
  - Internal rhymes (as many as possible)
  - Alliteration (pick two letters, P's and Q's style)
  - Similes ("I'm ____ like ____"), including cultural references to movies, games, and shows
  - Technique checklist: use at least 4 of metaphor/simile, double entendre, homophone, slang, and cultural references
  - Rhyme scheme (AABB, ABAB, etc.)
- **Story shapes**
  - Point-of-view flip (write it as the villain, your grandma, your phone)
  - Alter ego or character verse
  - Conversation verse (switch perspectives back and forth)
  - Story in reverse (Rewind style)
  - Five senses (hit all five)
  - Questions (a verse built from questions about the future, dreams, the world, etc.)

**Not in the app:** Personal or heavier prompts (mental health, family and culture, Where I'm From, letter to a younger you, your "Message," and anything like them) stay in Mr. Comiskey's slide deck, where he presents them himself. Keep the app's prompts light and playful.

### 3. Rhyme Board
Lots of rhyming words on screen at once, which has worked well with past classes. It can be used on its own or next to a Word Flow or Lyric Prompt.

- A wall of words from one rhyme family, big enough to read from the back of the room.
- Option to show two or three rhyme families at once, color-coded (useful for AABB or ABAB writing).
- Filters: syllable count and difficulty, with multisyllabic rhymes on Hard.
- Toggle for **near rhymes** (slant rhymes, common in hip hop), shown in a lighter style than perfect rhymes.
- Buttons to shuffle the words or switch to a new rhyme family.
- Pulls from the same school-safe word bank.

## Beat player (shared by both modes)

- **Built-in type beats:** a curated list (Mr. Comiskey supplies titles and links). Each entry has title, producer credit, YouTube ID, BPM, and an offset for where the 1 lands. Use placeholders until the real list arrives.
- **Bring your own beat:** paste any YouTube link, then type the BPM or use **tap tempo**, plus "tap on the 1" to set the downbeat.
- Use the YouTube IFrame API; read the player's current time to keep words lined up with the bar.
- YouTube access on student Chromebooks has been confirmed as fine.

## Word bank

- Built once, offline, and shipped as a static JSON file (no API calls at runtime).
- Each word stores: word, syllable count, rhyme family, difficulty, and optional theme tags.
- Source: common everyday words, with syllables and rhyme sounds from a public pronunciation dictionary.
- **School-safe:** nothing inappropriate and nothing easily read as innuendo. When in doubt, leave it out. Mr. Comiskey doesn't need to approve the list.

## Look and feel: "Studio wall" (shared with CueCard)

WordPlay and CueCard share one look, separate from the Lab apps. These are the creative, "play, not drill" apps. **The rule for every choice: naturalistic, not kitschy.** The materials and light look real; the type and buttons stay plain. CueCard's CLAUDE.md is the source of truth for this look; keep the two apps matching.

- **Projector first.** Huge text readable from the back of the room, few controls on screen, and settings tucked into a slide-out side panel. Chromebooks (1366 x 768) get the same view at a smaller size.
- **The wall:** a fabric photo covers the whole page (`textures/fabric-dark.jpg` or `textures/fabric-light.jpg`, copied from CueCard; only the current theme's photo loads). No frames, trays, chalk dust, smudges, or marker ghosting.
- **Two themes, with a toggle** named "Dark" and "Light" (saved in the browser as `wordplay-theme`; this isn't student data). Wall `#3a3e42` or `#c8c2b6`, text on the wall `#f3f1ea` or `#22262a`, and the main button `#f3f1ea` (dark) or `#22262a` (light).
- **Cards everywhere:** natural paper (`#f3f0e8` with `textures/paper-grain.png`), text `#22262a`, and a solid color band across the top that holds the card's label. No ruled lines, no tilt, 2px corners, and a soft layered shadow with the light from the upper left. Cards deal in by flipping over from a plain paper back. Keep animations quick (under half a second) and turn them off for users who prefer reduced motion.
- **Band colors** (the same as CueCard's): yellow `#dcb958`, red `#a94f45`, blue `#3a6c88`, and green `#527350`. Lyric Prompt categories: Starters yellow, Collisions red, Technique blue, and Story shapes green. Rhyme Board families: yellow, red, and blue. Battle sides: A yellow and B blue. In Word Flow, the band shows the current settings (or "Side A: your turn").
- **Bottom links** (Share class link and Full screen) are plain text buttons on the wall. The beat player sits on the wall under the card. The settings panel and pop-up message are plain, flat surfaces.
- **Fonts:** **Barlow** and **Barlow Condensed** only, self-hosted in `fonts/`. Barlow SemiBold or Bold for the words, prompts, and band labels; Barlow Condensed for the title, mode name, buttons, and small UI. No handwritten or typewriter fonts.
- **Save as image** draws the same look (fabric, paper cards, and bands) on a 1920-wide canvas in `js/image.js`.
- Avoid the generic "vibe-coded" look: no gradients, glowing buttons, or emoji used as UI decoration (emoji as visual prompts are fine).
- **Start screen:** three cards (Word Flow, Lyric Prompt, and Rhyme Board). Picking one grows it into a paper card that fills the space under the tabs, then fades to show the mode. The WordPlay title always goes back to the start screen.
- **Mode tabs:** three tabs centered at the top, in each mode's band color (Word Flow yellow, Lyric Prompt red, and Rhyme Board blue). The current mode's tab is in full color and underlined; the others are gray until you point at them.
- **Rhyme Board size:** the words are sized to fill the screen without scrolling (`fitBoard` in `js/rhymeboard.js`).

## Conventions

- App name and media file names match the subdomain (`wordplay`).
- Gets a box on the portal homepage (mrcomiskeyhomepage repo).
- Always use Oxford commas in any text Claude writes, including UI copy.
- Mr. Comiskey vibecodes and has little coding background: explain changes in plain language and keep the code simple and readable.

## Open items

- Real type beat list with links and BPMs (Mr. Comiskey)
- Starter content for templates, stems, and story prompts (draft from his slide deck, then he edits)
- Near rhymes need their own list or rule, since the pronunciation dictionary only matches perfect rhymes
