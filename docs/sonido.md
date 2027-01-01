# Sound and music

Made on 2026-12-30. Listen to each piece at `pruebas/sonido.html`. The game plays them through `src/sonido.ts`; the files are in `sonido/`.

## What was heard in 1844

| Point | Source | Strength |
|---|---|---|
| Dominican infantry companies had one drum and one fife each; cavalry companies had a bugle (clarín). The general staff had a drum major and a fife major | Decree 61 of 15 July 1845, in A. Moreta Castillo, Clío 190 (2015), p. 2 of the PDF | Good, but it is from 16 months after Santiago |
| The Haitian army in the south advanced "a tambor batiente" (with drums beating) after Azua | Beras, Clío 118-119 (1962), p. 10 of the PDF | Good. It is his narration, not a quote from 1844, and not about Santiago |
| A war hymn was written in March 1844: words by Félix María del Monte, music by Juan Bautista Alfonseca. It is said to have been sung in the campaigns until 1856 | Search excerpts from [Acento](https://acento.com.do/cultura/vicisitudes-del-canto-a-la-patria-9453868.html) and [Biblioteca del Congreso](https://bibliotecadelcongreso.gob.do/Libros/0003866.pdf) | **Not read in full.** Another article says it never became popular. We found no score |
| The tumba was the main dance until well into the 1800s; merengue appears around the middle of the century | Search excerpts about merengue history | Sources disagree on dates |

Avoid: today's national anthem (its music is from 1883) and accordion merengue (the accordion came later) in scenes set in 1844.

To look for: the score of the 1844 hymn. With it, the victory music could quote the real thing.

## What we take from other games

- Hitoshi Sakimoto (Final Fantasy Tactics, Tactics Ogre) says players do not give the music their full attention, so he limited how recognizable the melody is in minor passages ([interview](https://www.gamedeveloper.com/pc/interview-i-concerto-tactics-i---the-music-of-hiroki-kikuta-and-hitoshi-sakimoto)).
- Layers of one piece that come in as tension rises: drums first, then chords, then melody. A piece should run about 5 minutes before repeating, advice credited to Winifred Phillips ([Audient](https://audient.com/ko/tutorial/composing-music-video-games/)).

## Our design

- One battle piece, "La línea", in D minor at 88 beats per minute, in three layers that always play together: guitar and strings (your turn), drums and low strings (the enemy moves), fife, bugle and full melody (combat). It lasts 2:55 before repeating. The first half is the version approved first; the second half was added in the same style.
- Solo guitar for Toño's scenes. Short endings for victory and defeat.
- The music drops for a moment when a cannon fires.
- When each one plays: calm on your turn, drums when the enemy moves, everything when they attack. In the last two turns, or once a fort falls, the drums stay on your turn too.
- Separate volume for music and effects (river and birds follow the effects), starting at 40 and 50 (30 and 40 were set on a TV and came out too quiet elsewhere), remembered between visits. With the sound off, nothing is downloaded.
- Long pieces are at 24 kHz to use less data and memory on phones: about 4.4 MB in all, loaded while the player reads the opening.
- **Sound follows what is on screen.** A unit stands for many men, but the player sees one figure, so it sounds like one: one machete blow, one man's steps, one horse.
- Cavalry: hoofbeats made of noise, not tones (tones sounded like drums), with harness and a snort.
- The melodies are ours, not period music. The guitar, the 3-3-2 bass and the cinquillo rhythm are our choice for a Caribbean feel, without a source for Santiago in 1844.

All the sound is made by `pruebas/sonido/hacer.py`, with no recordings.
