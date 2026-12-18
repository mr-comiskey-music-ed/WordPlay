// Built-in type beats.
//
// To add a beat, copy one entry and change it:
//   title:    what students see in the menu
//   producer: who made it (credit them!)
//   youtube:  the video ID, the part after "youtu.be/" or "watch?v="
//   bpm:      the tempo
//   offset:   seconds into the video where the first "1" (downbeat) lands
//   key:      the key, if it's listed (just a note for the teacher for now)
//
// Leave bpm as null if it isn't listed: the beat player then opens Beat timing
// so someone can press Listen or Tap tempo.
//
// Producer names and offsets are still to fill in. With "Producer TBD", only the
// title shows under the beat. With offset 0, use "Tap on the 1" in class.
// New beats go at the END of the list, so beat numbers in posted links stay the same.

export const BEATS = [
  {
    title: "Fresh (Trap type beat)",
    producer: "Producer TBD",
    youtube: "bCAMase5CUk",
    bpm: 136,
    offset: 0,
    key: "G# minor",
  },
  {
    title: "Poetry Pt. II (Drake type beat)",
    producer: "Producer TBD",
    youtube: "H7ePLFb3k9M",
    bpm: 92,
    offset: 0,
    key: "B minor",
  },
  {
    title: "Don't Say Maybe (Drake type beat)",
    producer: "Producer TBD",
    youtube: "yD0bHtH1jEA",
    bpm: 85,
    offset: 0,
    key: "C minor",
  },
  {
    title: "Trust The Process (J. Cole type beat)",
    producer: "Producer TBD",
    youtube: "6U_4RlTFMLc",
    bpm: 87,
    offset: 0,
    key: null,
  },
  {
    title: "All I Really Need (J. Cole type beat)",
    producer: "Producer TBD",
    youtube: "1YSHdKzxE88",
    bpm: 158,
    offset: 0,
    key: null,
  },
  {
    title: "Splurge On You (Gunna type beat)",
    producer: "Producer TBD",
    youtube: "IYSlgbroCdE",
    bpm: 130,
    offset: 0,
    key: "D# minor",
  },
  {
    title: "Trust (Metro Boomin x 21 Savage type beat)",
    producer: "Producer TBD",
    youtube: "MwdH7YGC0FE",
    bpm: 164,
    offset: 0,
    key: "F minor",
  },
  {
    title: "Legend (Metro Boomin x 21 Savage type beat)",
    producer: "Producer TBD",
    youtube: "R-ZYu-EshZo",
    bpm: 158,
    offset: 0,
    key: "D minor",
  },
  {
    title: "Nosebleeds (Lil Baby type beat)",
    producer: "Producer TBD",
    youtube: "cgIdlbfslpA",
    bpm: null,
    offset: 0,
    key: null,
  },
  // The two original placeholder beats (titles, BPMs, and producers are guesses)
  {
    title: "Type Beat 1",
    producer: "Producer TBD",
    youtube: "C6TOfzGZrkM",
    bpm: 90,
    offset: 0,
    key: null,
  },
  {
    title: "Type Beat 2",
    producer: "Producer TBD",
    youtube: "vBM8xzTgcc0",
    bpm: 90,
    offset: 0,
    key: null,
  },
];
