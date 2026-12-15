# WordPlay

Freestyle words on the beat, lyric prompts, and rhyme boards for Mr. Comiskey's classes.
Live at **wordplay.mrcomiskey.com**.

It's a plain website: HTML, CSS, and JavaScript, with no build step, no accounts, and no
student data. Every setting lives in the page address, so one link gives the whole class
the same words and prompts.

## The three modes

- **Word Flow**: a new word lands on the 1 every 1, 2, or 4 bars. Options: difficulty
  (how hard a word is to rhyme), syllables, theme packs, rhyme mode (one rhyme family),
  next-word preview, rhyme chain, Lifeline, Battle view, fill-in-the-blank, a round timer,
  and a Rhyme Board alongside.
- **Lyric Prompt**: 21 prompt types in four groups (Starters, Collisions, Technique, and
  Story shapes), 8, 12, or 16 bars, a writing timer, an optional beat, Copy prompt,
  Save as image, and a Rhyme Board alongside.
- **Rhyme Board**: a wall of rhymes, one to three color-coded families, near rhymes
  (shown lighter), Shuffle, New rhyme family, "Rhymes for" a typed word, and Save as image.

## Sharing a link with the class

Set things up, open **Settings**, and press **Copy class link**. Post that link in
Classroom. Everyone who opens it sees the same words, in the same order, on the same bars.
**New words for everyone** makes a fresh set (a new class code).

## Common changes

| I want to... | Edit this file |
| --- | --- |
| Add or fix a type beat | `js/beats-list.js` (title, producer, YouTube ID, BPM, offset) |
| Change starter lines, stems, templates, story ideas | `js/prompts-content.js` |
| Change how a prompt type works | `js/prompt-types.js` |
| Remove a word from the word bank | add it to `BLOCK` in `tools/build-wordbank.py`, then rebuild (below) |
| Change colors or sizes | `css/style.css` (the wall, paper, and band colors are at the top, matched to CueCard). Check `STUDIO-WALL.md` first and change CueCard to match |

### Beat timing

Each beat has a **BPM** and an **offset** (seconds into the video where the first downbeat
lands). In class you can also fix timing live: **Tap tempo** (tap along to set BPM) and
**Tap on the 1** (tap right on a downbeat to line the words up). Both are saved in the link.

## Rebuilding the word bank

The word bank (`data/words.json`) is built once, offline, and the app just loads it.
To rebuild it after editing the block list or theme packs:

```
pip install pronouncing wordfreq nltk better_profanity
NLTK_ALLOW_PROXIED_URLOPEN=1 python -c "import nltk; nltk.download('wordnet')"
python tools/build-wordbank.py
```

Sources: common English words (wordfreq), syllables and rhymes (the CMU Pronouncing
Dictionary), word types (WordNet), and a profanity list plus a hand-made block list.
The rule is "when in doubt, leave it out."

## Trying it on your own computer

From this folder, run `python3 -m http.server 8000`, then open http://localhost:8000.
(Opening `index.html` directly won't work, because browsers block loading the word bank
from a file.)

## Deploying

Vercel serves this folder as-is (no build command). **Deploy after class ends**, not while
students are using the app.

## Files

```
STUDIO-WALL.md           the look, voice, and patterns shared with CueCard
index.html               the page
css/style.css            all the styles ("Studio wall" look, Dark and Light themes)
js/app.js                start screen, switching modes, settings panel, theme
js/wordflow.js           Word Flow
js/lyricprompt.js        Lyric Prompt
js/prompt-types.js       every prompt type
js/prompts-content.js    the prompt text (edit freely)
js/rhymeboard.js         Rhyme Board
js/beat.js               the beat player (YouTube, click track, tap tempo)
js/beats-list.js         the built-in type beats
js/words.js              word bank helpers (filters, rhymes, word order)
js/image.js              Save as image (PNG, made in the browser)
js/rng.js                seeded random numbers (same link = same words)
js/state.js              settings in the page address
js/ui.js                 small helpers for buttons and the panel
data/words.json          the word bank
tools/build-wordbank.py  builds the word bank
fonts/                   Barlow and Barlow Condensed (self-hosted, with license)
textures/                fabric wall photos and paper grain (copied from CueCard)
```
