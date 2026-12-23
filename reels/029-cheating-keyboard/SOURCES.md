# Sources

## Claim 1: the touch area of a key changes with the letters already typed, and the drawn key does not
1. **US patent 8,232,973 B2** (Apple Inc.; "Method, device, and graphical user interface providing word recommendations for text input").
   https://patents.google.com/patent/US8232973B2/en
   > "the size of the hidden hit region for the key icon 'D' increases because 'God' is a common English word. Thus, the key icon 'D' may be
   > activated even if the next finger contact … is on the visible area of the key icon 'F.'"
2. **Gunawardana, Paek, Meek (Microsoft Research), "Usability Guided Key-Target Resizing for Soft Keyboards", IUI 2010.**
   https://microsoft.com/en-us/research/wp-content/uploads/2016/02/paper-final.pdf
   > "underlying target areas for keys, rather than the keys themselves, are dynamically resized based on their probabilities"
   > "touches on parts of the rendered 'y' key may return 't' if the previous input was 'habi' because 'habit' is more probable than 'habiy.'"

These two are independent, and each one describes exactly what the film shows: a touch on one drawn key returns its neighbour.

Supporting pages that were read:
- Google Research, "The Machine Intelligence Behind Gboard" (2017): "robust spatial models that map fuzzy sequences of raw touch points to
  keys". https://research.google/blog/the-machine-intelligence-behind-gboard/
- Gboard spatial model, arXiv 2209.11311: the plain model is a Gaussian with σ = 0.55 key widths.
- AppleInsider, 2012-07-31, on the testimony about the first iPhone keyboard: it "enlarges the effective area of the virtual keyboard's
  buttons based on a predictive input system without resizing the visual keyboard asset".
- 9to5Mac, 2018-08-08: "a plain-looking keyboard that intelligently adjusted the invisible touch targets on-the-fly".
- iPhoneLife: "The keys themselves don't get bigger—just the tap zones." Inverse (47911) gives the example "tim" → "e".

## Claim 2: after «احب» the letter «ك» is far more likely than «ط»
Counted for this film in the OpenSubtitles 2018 Arabic word list (hermitdave/FrequencyWords, `ar_full.txt`, 171,770,423 words, hamza forms
of alif merged): «احبك» 47,592, «احبط» 162. Next letter after «احب»: ك 28 %, ب 11 %, ه 11 %, ط 0.3 %. The shares in `js/copy.mjs` (`NEXT`)
come from the same count and drive the size of every cushion, so the picture of the guesses is data and not decoration.
Layout check: «ك» and «ط» are neighbours on the standard Arabic phone layout (second row, left end: … ن م ك ط).

## What is an illustration, and what is not known
- The sizes are **not to scale**. The film says so («رسم توضيحي»). Real keyboards also protect the middle of each key, as the Microsoft paper
  recommends; the thumb in the film therefore lands on the edge of «ط» on the side of «ك», not on its centre.
- The mechanism is documented; the exact Arabic pair was **not tested** on a phone. No recent independent test of a current phone was found.
  The caption invites the viewer to try, and does not promise a result.
- Autocorrect after the word is a different feature and is not used in the film.

## Myths checked and dropped
Upside-down tap offset (inferred by testers, never confirmed), pull-to-refresh as a slot machine (an analogy, no study), dead lift buttons
(depends on the country and the lift), progress bars (true, Harvard Business School 2011, but not something a thumb can feel).

## Sound and assets
- Voice: Fahad through `engine/tools/say.py`, take `fahad2`. 623 of 5,000 characters used in all, with the rejected first voice.
- Score: written for this film on the Mort1d engine (MIT, licence in the folder). Hits: sfx-kit (CC0) from `assets/sfx-library`.
- Fonts: IBM Plex Sans Arabic, IBM Plex Mono (OFL). Logo: FortuneCode brand files.
