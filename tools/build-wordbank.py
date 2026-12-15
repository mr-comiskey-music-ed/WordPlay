"""
Builds data/words.json, the WordPlay word bank.

Run this once, offline, whenever you want to rebuild the word list.
The app itself never calls an API: it just loads the JSON file this makes.

  pip install pronouncing wordfreq nltk better_profanity
  NLTK_ALLOW_PROXIED_URLOPEN=1 python -c "import nltk; nltk.download('wordnet')"
  python tools/build-wordbank.py

Sources:
  - wordfreq: which English words are common in everyday use
  - CMU Pronouncing Dictionary (via the `pronouncing` package): syllables and rhyme sounds
  - WordNet (via nltk): drops function words and names, and finds concrete nouns and verbs
  - better_profanity's word list, plus the hand-made block list below

School-safe rule: when in doubt, leave it out. Add any word to BLOCK to remove it.
"""

import json
import os
import re
from collections import defaultdict

import better_profanity
import pronouncing
import wordfreq
from nltk.corpus import wordnet as wn

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "data", "words.json")

TOP_N = 14000  # how many of the most common English words to consider

# ---------------------------------------------------------------- block list
# Anything that is rude, violent, about drugs or alcohol, sexual, or easy to
# read as innuendo in a high school classroom. Over-blocking is fine.
BLOCK = set("""
ass asses arse butt butts booty bum bums behind bottom bottoms crack cracks
balls ball's nuts nut sack sacks wood woody hard harder hardest hardly erect erection
wet wetter moist lick licks licking licked suck sucks sucker suckers sucking sucked
blow blows blowing blown blew bang bangs banging banged screw screws screwed screwing
hump humps humping hooker hookers pimp pimps pimping ho hoe hoes thot
breast breasts boob boobs nipple nipples chest bra bras panties thong thongs
thigh thighs naked nude nudes nudity strip stripper strippers stripping stripped
sexy sex sexual sexually seduce seductive kiss kisses kissing kissed horny
cock cocks rooster beaver beavers pussy kitty kitties muff dick dicks johnson
weiner wiener wieners sausage sausages banana bananas cucumber cucumbers
melons melon juggs jugs knockers package packages member members tool tools
come comes coming came cum load loads spit swallow swallowed swallowing
penetrate penetration insert inserted inserting thrust thrusts thrusting
pound pounding pounded rub rubs rubbing rubbed stroke strokes stroking
moan moans moaning groan spank spanked spanking whip whipped whips chains
bed beds bedroom sheets virgin virgins lover lovers lust affair affairs
orgasm climax foreplay intercourse condom condoms pregnant pregnancy
rape raped rapist molest abuse abused abusive incest pedophile
kill kills killed killing killer killers murder murders murdered murderer
dead death deaths die dies died dying suicide shoot shoots shooting shot shots
shooter gun guns pistol rifle bullet bullets weapon weapons knife knives
stab stabbed stabbing blood bloody bleed bleeding war wars bomb bombs bombing
terror terrorist terrorists attack attacks violent violence assault fight fights
fighting hang hanged hanging noose torture tortured corpse corpses grave graves
choke choked choking strangle massacre slaughter execute executed execution
drug drugs dope weed pot high stoned joint joints blunt blunts smoke smokes
smoking smoked cocaine coke crack heroin meth pills pill overdose addict addicts
addicted addiction dealer dealers beer beers wine wines vodka whiskey liquor
drunk drunken booze alcohol alcoholic bar bars shots tipsy hangover cigarette
cigarettes tobacco vape vaping lean molly acid trip trips tripping
hell damn damned crap crappy piss pissed bitch bastard slut whore sucks
gay lesbian queer homo trans transgender racist racism race races slave slaves
slavery nazi nazis hitler jew jews jewish muslim christian islam church
retard retarded idiot idiots stupid dumb moron fat fatty ugly loser losers
hate hates hated hater haters jail prison prisoner cop cops gang gangs gangster
thug thugs crime criminal steal stole stolen rob robbed robbery
hooters wang dong dongs schlong shaft shafts pole poles rod rods stiff stiffy
bone bones boner boned boning hole holes slit gash taco tacos box boxes
cherry cherries pop popped popping deep deeper inside entering mount mounted
ride rides riding rode rider spread spreading legs leg lap laps
toy toys vibrator jerk jerks jerking jerked yank wank tit tits titty
ballsack scrotum testicles penis vagina anus anal rectum bowel bowels poop pee
peeing urine feces fart farts farting toilet toilets diarrhea vomit puke
bust busted busting bust's skeet beat-off
nazi kkk klan lynch lynching marijuana cannabis tequila rum brandy champagne
cocktail cocktails pub pubs tavern casino gambling bet betting lottery
crusade jihad genocide holocaust warfare wartime battlefield soldier soldiers
sniper missile missiles grenade ammo ammunition militia hostage kidnap
satan devil demon demons cult bitter breed breeding mate mating seed semen
sperm hormone hormones puberty erotic porn porno stud studs hottie babe babes
cougar pickup naughty kinky tease teasing flirt flirting dildo bikini lingerie
police policeman army drink drinking christ bible terrorism explosion explosive
explode deadly sexuality sexist imprisonment exploitation shotgun coffin gamble
probation kidnapping homosexual prostitution bisexual firearm assassin
assassination dictatorship stupidity whisky violently addictive suicidal
cockpit cigar graveyard intimate injection needle discrimination worship slap
rear
underwear diaper tampon pad pads period menstrual organ organs gland glands
""".split())

# Words that wordfreq rates as common but that aren't useful prompts.
BORING = set("""
the a an and or but if of to in on at by for with from as is am are was were be
been being have has had do does did not no yes it its it's this that these those
there here than then so very just also too can could would should will shall may
might must i me my mine you your yours he him his she her hers we us our ours they
them their theirs who whom whose which what when where why how all any some each
every both either neither one two three four five six seven eight nine ten
mr mrs ms dr st etc ok okay oh uh um yeah hey hi hello ha haha lol
matt kat cole mike bob joe jim tim tom ron sam ben dan ted ken ann kate jan
sic yea
""".split())

# British spellings, when the American spelling is also in the bank
# (so the Rhyme Board doesn't show "modeling" and "modelling" side by side).
BRITISH = set("""
apologise armour behaviour catalogue centre colour colours defence favour
favourite harbour honour honourable humour labour licence metre modelling
neighbour neighbourhood organisation realise recognise theatre travelling
""".split())

# Theme packs: hand-picked, school-friendly words. Words that the pronouncing
# dictionary doesn't know are skipped automatically.
THEMES = {
    "food": """pizza pasta taco burrito rice beans bread toast bagel donut cookie
        cake pie candy chips fries burger noodles soup salad apple orange grape
        lemon mango peach pear plum berry corn carrot potato tomato onion pepper
        cheese butter honey syrup pancake waffle cereal milk juice tea coffee
        cocoa sugar salt spice chicken turkey fish shrimp steak waffle snack
        lunch dinner breakfast dessert sandwich popcorn pretzel cupcake muffin
        sauce gravy ketchup mustard pickle avocado tortilla dumpling spaghetti""",
    "chicago": """chicago lake wind windy city bean skyline tower river bridge
        train el subway bus loop downtown corner block alley porch bungalow
        snow winter summer beach pier navy wrigley cubs sox bulls bears hawks
        hot dog relish pizza deep dish beef italian polish street avenue
        neighborhood park museum zoo field fountain lane tech blues jazz house
        skyline marathon parade festival lakefront""",
    "school": """school class teacher student desk chair book notebook paper pen
        pencil eraser marker locker hallway bell lunch recess homework quiz
        grade test essay chapter project poster binder backpack bus gym
        library principal schedule semester tardy pass study lesson math science
        history english spanish art music band choir chromebook laptop email
        teammate friend group partner deadline question answer""",
    "sports": """ball game team coach player court field goal score shot net
        hoop basket dunk layup pass assist rebound jersey sneaker cleat helmet
        glove bat base pitch catch throw run sprint race medal trophy champion
        season playoff final overtime whistle referee crowd stadium arena
        tennis soccer football baseball basketball hockey track swim volleyball
        skate board bike ski jump kick punt huddle rookie veteran""",
    "music": """beat bar verse hook chorus bridge melody rhythm tempo drum bass
        snare kick hat piano guitar keys synth sample loop mic speaker song
        album track mixtape studio record vinyl stage crowd show tour lyric
        rhyme flow freestyle cypher producer engineer mix master headphones
        volume echo reverb tune note chord scale harmony band choir""",
    "nature": """sun moon star sky cloud rain storm thunder lightning wind snow
        ice river lake ocean wave beach sand rock stone mountain hill valley
        forest tree leaf flower grass garden seed root branch bird eagle hawk
        fox wolf bear deer rabbit squirrel butterfly bee spring summer autumn
        winter sunrise sunset desert island volcano rainbow""",
}

# Concrete noun categories in WordNet (good for "noun collision" titles).
CONCRETE = {"noun.artifact", "noun.food", "noun.animal", "noun.plant", "noun.object",
            "noun.substance"}
VERB_KINDS = {"verb.motion", "verb.contact", "verb.creation", "verb.perception",
              "verb.communication", "verb.change", "verb.consumption", "verb.weather",
              "verb.competition", "verb.body"}


def load_profanity():
    path = os.path.join(os.path.dirname(better_profanity.__file__), "profanity_wordlist.txt")
    words = set()
    with open(path) as f:
        for line in f:
            line = line.strip().lower()
            if line and " " not in line:
                words.add(line)
    return words


def is_school_safe(word, profane):
    if word in BLOCK or word in profane:
        return False
    # also catch simple plurals and -ing / -ed forms of blocked words
    for suffix in ("s", "es", "ing", "ed", "er", "y"):
        if word.endswith(suffix) and word[: -len(suffix)] in BLOCK:
            return False
    return True


def is_real_word(word):
    """In WordNet and not only a proper name."""
    synsets = wn.synsets(word)
    if not synsets:
        return False
    if all(s.instance_hypernyms() for s in synsets):
        return False  # only a name of a person or place
    lemmas = wn.lemmas(word)
    if lemmas and all(l.name()[0].isupper() for l in lemmas):
        return False  # only used as a name, like "Maria" or "Hindi"
    return True


def is_inflected(word):
    """True for past tenses and plurals, like "planned" or "tells"."""
    if word.endswith("ed"):
        base = wn.morphy(word, wn.VERB)
        if base and base != word:
            return True
    if word.endswith("s") and not word.endswith("ss"):
        base = wn.morphy(word, wn.NOUN) or wn.morphy(word, wn.VERB)
        if base and base != word:
            return True
    return False


def pick_pron(word):
    prons = pronouncing.phones_for_word(word)
    return prons[0] if prons else None


def rhyme_key(pron):
    # Treat main stress (1) and secondary stress (2) the same, so "year" and
    # "hemisphere" land in the same rhyme family.
    return pronouncing.rhyming_part(pron).replace("2", "1")


# Near (slant) rhyme rule: same vowels, and consonants that only need to be
# in the same "family" (stops with stops, nasals with nasals, etc).
# This is a first-pass rule, not a full model of slant rhyme.
CONS_CLASS = {
    "P": "stop", "B": "stop", "T": "stop", "D": "stop", "K": "stop", "G": "stop",
    "M": "nasal", "N": "nasal", "NG": "nasal",
    "F": "fric", "V": "fric", "TH": "fric", "DH": "fric", "S": "fric", "Z": "fric",
    "SH": "fric", "ZH": "fric", "HH": "fric", "CH": "fric", "JH": "fric",
    "L": "L", "R": "R", "W": "gl", "Y": "gl",
}


def near_key(rkey):
    out = []
    for ph in rkey.split():
        if ph[-1].isdigit():
            out.append(ph[:-1])  # vowel without stress mark
        else:
            cls = CONS_CLASS.get(ph, ph)
            # collapse runs of the same consonant class
            if not out or out[-1] != cls:
                out.append(cls)
    return " ".join(out)


def word_kind(word):
    """'n' for concrete nouns, 'v' for action verbs, '' otherwise."""
    synsets = wn.synsets(word)
    if not synsets:
        return ""
    first = synsets[0]
    lemma_names = [l.name().lower() for l in first.lemmas()]
    if word not in lemma_names:
        return ""  # inflected form, like "running"
    if first.pos() == "n" and first.lexname() in CONCRETE:
        return "n"
    if first.pos() == "v" and first.lexname() in VERB_KINDS:
        return "v"
    return ""


def main():
    profane = load_profanity()
    freq_words = wordfreq.top_n_list("en", TOP_N)
    rank = {w: i for i, w in enumerate(freq_words)}

    theme_tags = defaultdict(set)
    for theme, text in THEMES.items():
        for w in text.split():
            theme_tags[w.lower()].add(theme)

    candidates = []
    seen = set()
    for w in freq_words + sorted(theme_tags):
        if w in seen:
            continue
        seen.add(w)
        if not re.fullmatch(r"[a-z]{3,14}", w):
            continue
        if w in BORING or w in BRITISH or not is_school_safe(w, profane):
            continue
        pron = pick_pron(w)
        if not pron:
            continue
        if w not in theme_tags and not is_real_word(w):
            continue
        # skip plurals and past tenses like "tells" or "claimed": the base word is
        # more useful as a prompt (theme words are kept as written)
        if w not in theme_tags and (not wn.lemmas(w) or is_inflected(w)):
            continue
        # skip abbreviations read as letters, like "ac" (A-C)
        if len(w) <= 3 and pronouncing.syllable_count(pron) >= 2:
            continue
        candidates.append((w, pron))

    # Group by rhyme family
    fam_words = defaultdict(list)
    info = {}
    for w, pron in candidates:
        rk = rhyme_key(pron)
        if not rk:
            continue
        syl = pronouncing.syllable_count(pron)
        if syl < 1 or syl > 5:
            continue
        info[w] = (rk, syl)
        fam_words[rk].append(w)

    # Number the families, most common word first gives the family its label
    fam_keys = sorted(fam_words, key=lambda k: min(rank.get(w, TOP_N) for w in fam_words[k]))
    fam_index = {k: i for i, k in enumerate(fam_keys)}
    families = []
    for k in fam_keys:
        ws = sorted(fam_words[k], key=lambda w: rank.get(w, TOP_N))
        families.append({"key": k, "near": near_key(k), "label": ws[0]})

    words = []
    for w, (rk, syl) in info.items():
        rhymes = len(fam_words[rk]) - 1
        common = rank.get(w, TOP_N) < 5000
        if syl == 1 and rhymes >= 6 and common:
            diff = 1  # easy
        elif syl >= 3 or rhymes <= 1:
            diff = 3  # hard
        else:
            diff = 2  # medium
        tags = sorted(theme_tags.get(w, []))
        entry = [w, syl, fam_index[rk], diff]
        kind = word_kind(w)
        if tags or kind:
            entry.append(",".join(tags))
        if kind:
            entry.append(kind)
        words.append((rank.get(w, TOP_N), entry))

    words.sort(key=lambda x: x[0])
    data = {
        "about": "WordPlay word bank. Each word: [word, syllables, family index, "
                 "difficulty 1-3, themes (comma list, optional), kind n/v (optional)]. "
                 "Built by tools/build-wordbank.py.",
        "themes": sorted(THEMES),
        "families": [[f["label"], f["key"], f["near"]] for f in families],
        "words": [e for _, e in words],
    }
    with open(OUT, "w") as f:
        json.dump(data, f, separators=(",", ":"))

    from collections import Counter
    c = Counter(e[3] for _, e in words)
    print(f"{len(words)} words, {len(families)} families -> {OUT}")
    print("easy/medium/hard:", c[1], c[2], c[3])
    print("nouns:", sum(1 for _, e in words if len(e) > 5 and e[5] == "n"),
          "verbs:", sum(1 for _, e in words if len(e) > 5 and e[5] == "v"))
    for t in THEMES:
        print(t, sum(1 for _, e in words if len(e) > 4 and t in e[4].split(",")))


if __name__ == "__main__":
    main()
