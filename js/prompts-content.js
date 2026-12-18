// Starter content for Lyric Prompt and Word Flow.
// This is plain text: edit, add, or remove lines freely. Keep it light and
// playful. Personal or heavier prompts stay in the slide deck, not here.
// Everything here is original: no real song lyrics.

// Starter lines: "Finish this verse starting from..."
export const STARTER_LINES = [
  "The bus was late again...",
  "I opened up my locker and...",
  "Nobody warned me about the cafeteria on taco day...",
  "Sunday morning, the whole block was quiet...",
  "My phone hit one percent right when...",
  "The lights went out at the talent show...",
  "I found twenty dollars in my winter coat...",
  "The Red Line stopped between two stations...",
  "It snowed in April, so...",
  "I said I'd be there by seven...",
  "The beat dropped and the whole room...",
  "The elevator doors opened and...",
  "I tried to cook dinner for the first time...",
  "My little cousin asked me why the sky...",
  "The group chat went silent when...",
  "Halfway up the Ferris wheel...",
  "The substitute walked in carrying a giant box...",
  "I woke up and my shoes were gone...",
  "The wind off the lake hit different today...",
  "My dog figured out how to open the fridge...",
  "Down by one with three seconds left...",
  "I wrote my name on the foggy window...",
  "If my backpack could talk, it would say...",
  "I missed the last train, so...",
  "There's a door in my building nobody opens...",
  "The ice cream truck showed up in December...",
  "The fire drill went off in the middle of my solo...",
  "Every pigeon on the block knows my name...",
  "I pressed record and the mic said...",
  "The vending machine gave me two snacks and...",
];

// Sentence stems: each line starts with one of these.
export const STEM_SETS = [
  { name: "Hopes", stems: ["I hope...", "I wish...", "Someday...", "I can see..."] },
  { name: "Thankful", stems: ["I'm thankful for...", "Shout out to...", "I appreciate...", "Without it, I..."] },
  { name: "Flex", stems: ["I'm the type to...", "You can catch me...", "I never...", "I always..."] },
  { name: "What if", stems: ["If I could fly...", "If I ran the school...", "If I had a robot...", "If I could rewind..."] },
  { name: "Then and now", stems: ["I remember...", "Back then...", "Right now...", "Next year..."] },
  { name: "Senses", stems: ["I hear...", "I see...", "I taste...", "I feel..."] },
  { name: "House rules", stems: ["Rule number one...", "Never...", "Always...", "And don't forget..."] },
  { name: "Weekend", stems: ["Friday night...", "Saturday morning...", "Sunday...", "Monday comes and..."] },
];

// Fill-in templates (Mad Libs style). Each one is 4 lines.
export const TEMPLATES = [
  ["____ is what we eat", "____ is where we're from", "____ is how we move", "____ is what we've become"],
  ["Wake up to the sound of ____", "Step outside and feel the ____", "Everybody on the block says ____", "But I'm the one who ____"],
  ["My shoes are ____", "My jacket's ____", "My playlist's full of ____", "And I'm on my way to ____"],
  ["They told me ____", "But I said ____", "Now look at me ____", "While they're still ____"],
  ["The kitchen smells like ____", "The TV's playing ____", "My little brother's yelling ____", "It must be ____"],
  ["Give me a ____ and a ____", "Turn it up to ____", "If you see me ____", "Tell them I was ____"],
  ["In the hallway I'm ____", "In the class I'm ____", "On the bus I'm ____", "But on the beat I'm ____"],
  ["Roses are ____", "The sky is ____", "My lunch was ____", "And so are ____"],
  ["I got ____ in my pocket", "____ on my mind", "____ in my headphones", "And ____ every time"],
  ["Snow on the ____", "Steam from the ____", "Lights on the ____", "Chicago, you're ____"],
];

// "Every other line": original lines with blank lines in between.
// Each set has 8 lines, enough for 16 bars.
export const LINE_SETS = [
  [
    "The alarm went off at a quarter to eight",
    "I'm out the door with a waffle on a plate",
    "The bus driver nodded like he knew the deal",
    "Headphones on, I can finally feel",
    "The city waking up in a million ways",
    "Steam from the sidewalk, sun through the haze",
    "By the time the bell rings I already know",
    "Today's the day I'm gonna steal the show",
  ],
  [
    "My grandma's kitchen has a radio on",
    "She's been singing that song since the break of dawn",
    "Pots on the stove and the windows fogged",
    "The cat on the counter and the dog on the rug",
    "She tells me stories about back in the day",
    "Hands full of flour, she won't let me stay",
    "Out of the kitchen, she says, go play",
    "But the smell of that bread makes me find a way",
  ],
  [
    "Summer night and the block is alive",
    "Ice cream truck playing songs from '95",
    "Somebody's uncle got the grill going strong",
    "Somebody's speaker got the very same song",
    "Fire hydrant open and the kids run through",
    "Grandma on the porch says, I see you",
    "Streetlights flicker, it's time to head in",
    "Tomorrow we'll be back just to do it again",
  ],
  [
    "There's a robot in the hallway and it won't say why",
    "It just keeps on blinking at the passersby",
    "The principal tried to give it a pass",
    "It rolled right past him into history class",
    "It answered every question that the teacher asked",
    "Then it asked for a snack and a pencil, fast",
    "By lunch it was famous, by three it was gone",
    "But it left a little note that said: keep going on",
  ],
];

// Word Flow "fill in the blank": a short way to start the line. The student
// says whatever they want after it and ends on a rhyme for the word. Keep
// these short (2 to 5 words) so there's plenty of room left in the bar.
export const FILL_LINES = [
  "Stepped in the room...",
  "Woke up this morning...",
  "Been working on my flow...",
  "Running for the bus...",
  "Mom said be home...",
  "Pen to the paper...",
  "Got my headphones on...",
  "Chicago winter...",
  "Last bell rings...",
  "Everybody asking...",
  "Pizza in my hand...",
  "Tell the DJ...",
  "In the back of class...",
  "Coach said hustle...",
  "Little brother...",
  "Sun on my face...",
  "They said I couldn't...",
  "Saturday morning...",
  "Took the long way home...",
  "One more verse...",
];

// Topics for technique challenges.
export const TOPICS = [
  "your favorite food", "a snow day", "the bus ride to school", "your sneakers",
  "a rainy Saturday", "your phone", "a slice of pizza", "the last day of school",
  "a basketball game", "a video game you love", "your neighborhood", "the weekend",
  "a road trip", "a summer night", "your headphones", "breakfast", "a lost sock",
  "a superhero with a boring power", "the lunch line", "a talent show",
  "a pet that thinks it's the boss", "a day at the beach", "a field trip gone weird",
  "the best sandwich ever made", "a thunderstorm", "a dance-off",
];

// Similes: "I'm ____ like ____"
export const SIMILE_WORDS = [
  "cold", "fast", "quiet", "loud", "bright", "smooth", "sharp", "heavy", "sweet",
  "fresh", "tall", "hungry", "lucky", "focused", "calm", "slick", "hot", "clean",
];
export const REFERENCE_KINDS = [
  "a movie hero", "a video game boss", "a cartoon character", "a cooking show",
  "a superhero", "a sports legend", "a famous song", "a TV show", "an animal",
  "a Chicago landmark", "a meme", "a board game",
];

export const TECHNIQUES = [
  "Metaphor or simile",
  "Double entendre (a line with two meanings)",
  "Homophone (words that sound the same, like right/write)",
  "Slang",
  "A cultural reference (a movie, game, show, or song)",
];

export const RHYME_SCHEMES = [
  { scheme: "AABB", note: "Couplets: lines 1 and 2 rhyme, then lines 3 and 4." },
  { scheme: "ABAB", note: "Every other line rhymes." },
  { scheme: "ABBA", note: "The outside lines rhyme, and so do the inside lines." },
  { scheme: "AAAA", note: "Every line ends on the same rhyme. Go long!" },
  { scheme: "ABCB", note: "Only lines 2 and 4 have to rhyme." },
];

// Story shapes
export const POV_SUBJECTS = [
  "a snow day", "the big game", "the first day of school", "a power outage",
  "a birthday party", "a road trip", "a fire drill", "picture day",
  "a trip to the grocery store", "the school dance",
];
export const POV_NARRATORS = [
  "the villain", "your grandma", "your phone", "a pigeon on the L tracks",
  "the school bus", "a lost sneaker", "the last slice of pizza", "a traffic cone",
  "your alarm clock", "the class pet", "a backpack", "the moon",
  "a vending machine", "the cafeteria tray", "a snowflake",
];

export const ALTER_EGO = {
  jobs: [
    "a space pirate", "a detective", "a chef", "a wizard", "a robot", "a superhero",
    "a time traveler", "a famous DJ", "a dragon trainer", "a secret agent",
    "a deep-sea explorer", "a race car driver",
  ],
  quirks: [
    "is scared of pigeons", "only talks in rhymes", "never takes off their sunglasses",
    "has a pet cactus", "is always five minutes late", "collects lost socks",
    "can't stop dancing", "eats cereal for every meal", "hums when they're nervous",
    "carries a tiny umbrella everywhere",
  ],
  missions: [
    "save the city before lunch", "win the championship", "find the missing recipe",
    "get to the concert on time", "rescue a cat from the Bean", "beat the final boss",
    "open the world's biggest pizza shop", "make it home before the streetlights come on",
  ],
};

export const CONVERSATIONS = [
  ["a cat", "a dog"], ["the sun", "the moon"], ["a phone", "its charger"],
  ["a pizza", "a salad"], ["summer", "winter"], ["an alarm clock", "a sleepy kid"],
  ["a sneaker", "a puddle"], ["a pencil", "an eraser"], ["the city", "the lake"],
  ["a guitar", "a drum"], ["a pigeon", "a squirrel"], ["the beat", "the rapper"],
];

export const REVERSE_ENDINGS = [
  "The cake is on the floor.",
  "Everyone in the gym is cheering.",
  "I'm soaking wet at the bus stop.",
  "The dog is wearing my hat.",
  "The whole class is laughing.",
  "There's glitter everywhere.",
  "I'm holding a trophy.",
  "The power just came back on.",
  "We're all stuck in the elevator, singing.",
  "I'm on a train going the wrong way.",
];

export const SENSE_SETTINGS = [
  "a summer street festival", "the school cafeteria", "a snow day",
  "a basketball court at sunset", "a kitchen on a holiday", "the beach in July",
  "a thunderstorm", "a movie theater", "a bakery", "a train ride downtown",
  "a county fair", "a campfire",
];

export const QUESTION_THEMES = [
  "the future", "dreams", "the world", "outer space", "your city in 50 years",
  "animals", "music", "time travel", "the ocean", "robots",
];

// Themes that shouldn't come up in prompts back to back. If either of the last
// two prompts matched a theme, the next prompt skips that theme. Add a theme
// here (a name and the words that give it away) to spread it out too.
export const SPREAD_OUT = [
  {
    name: "sports",
    words: /\b(basketball|baseball|football|soccer|court|hoop|dunk|coach|championship|big game|gym|trophy|sports?|jersey|stadium|playoffs?)\b/,
  },
];
