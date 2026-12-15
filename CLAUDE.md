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

## Look and feel (shared with CueCard)

WordPlay and CueCard share one look, separate from the Lab apps. These are the creative, "play, not drill" apps.

- **Projector first.** Huge text readable from the back of the room, few controls on screen, and settings tucked into a slide-out side panel. Chromebooks get the same view at a smaller size.
- **Cards everywhere.** Prompts, words, and constraints sit on cards that flip or deal in. Keep animations quick (under half a second) and turn them off for users who prefer reduced motion.
- **Two themes, with a toggle** (remember the choice in the browser; this isn't student data):
  - **Dark = chalkboard:** deep green-black board with chalk dust, faint eraser smudges, a wood frame, and a wooden chalk tray.
  - **Light = whiteboard:** off-white board with faint marker ghosting, a metal frame, and a metal marker tray.
- **Matches CueCard (v3 look).** The page is the board itself. Words, prompts, and rhyme families sit on pastel index cards (yellow, pink, blue, and green, the same paper colors as CueCard) with faint rules, a typed header line, and slight tilts. Cards flip over from a blank back when they're dealt. The beat player and sharing links sit on the tray as small cream paper tags. Textures are copied from CueCard's CSS (drawn by the browser, no image files).
- **Color-coding is by paper color**, the same on both boards: Lyric Prompt categories (Starters yellow, Collisions pink, Technique blue, Story shapes green), Rhyme Board families (yellow, pink, blue), and Battle sides (A yellow, B blue).
- **Fonts:** **Barlow** throughout (it's what Mr. Comiskey uses across his apps): SemiBold or Bold for the actual words and prompts so they're readable from far away, and Barlow Condensed for buttons and small UI. Special Elite (typewriter) for card labels, the mode name, settings headings, tray tags, and notes. Cabin Sketch (chalkboard) and Permanent Marker (whiteboard) for the WordPlay title only, subset to the letters in "WordPlay". Self-host the fonts to keep things fast on Chromebooks.
- Buttons have hand-drawn, uneven corners, like CueCard's.
- Avoid the generic "vibe-coded" look: no gradients, glowing buttons, or emoji used as UI decoration (emoji as visual prompts are fine).
- **Start screen:** three index cards (Word Flow, Lyric Prompt, and Rhyme Board) that flip to open each mode. The WordPlay title always goes back to the start screen.

## Conventions

- App name and media file names match the subdomain (`wordplay`).
- Gets a box on the portal homepage (mrcomiskeyhomepage repo).
- Always use Oxford commas in any text Claude writes, including UI copy.
- Mr. Comiskey vibecodes and has little coding background: explain changes in plain language and keep the code simple and readable.

## Open items

- Real type beat list with links and BPMs (Mr. Comiskey)
- Starter content for templates, stems, and story prompts (draft from his slide deck, then he edits)
- Near rhymes need their own list or rule, since the pronunciation dictionary only matches perfect rhymes
