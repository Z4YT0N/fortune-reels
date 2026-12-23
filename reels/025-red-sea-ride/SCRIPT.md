# Script: «رسالتك ما تطلع للفضاء»

25.8 s, 1080x1920, 30 fps, 128 BPM (55 beats). One shot from the first frame to the logo. The camera is the message.

## The viral film this is built on

The owner's rule of 2026-12-22: a proven viral may be remade our way.

- Topic and structure: **"How The Internet Travels Across Oceans", VISION**, https://www.youtube.com/watch?v=yd1JhZzoS6A, 11,898,508 views on 2026-12-22.
- More proof for the same topic, same day: SidTalk Hindi 22.6 M (6epiGBMXBDs), Cleo Abram 3.9 M in three weeks (IiccMHqXxVo), Vox 3.2 M (Ve810FHZ1CQ), Arabic «الإنترنت بيجي منين؟» 2.5 M (IDXL0K6QyGs), the short "How Undersea Internet Cables are Laid" 5 M (YKfmxxcseu0), "Shark attack on subcable" 1.8 M (1ex7uTQf4bQ).
- Hook structure from `TRENDS.md`: "It's not what you think it is" (677 K, x309 of the channel) and the endless zoom (1 M, x186).
- What we made clearly better: those films look at the cable from outside. Here the viewer **is inside the light**, over the real sea bed of the Red Sea, and then checks the speed with their own eyelid.
- Nothing was taken from them: no footage, sound, model, map or logo. Pictures, words, motion and score are new.

## Candidates

Scores out of 10: thumb = stops the thumb in one second; mute = understood without sound; send; again = a reason to watch again; new = new to the eye; code = can be built in code.

| # | Idea | thumb | mute | send | again | new | code | sum |
|---|---|---|---|---|---|---|---|---|
| A | Your message does not go to space: fall from the satellite, ride inside the glass from Jeddah to Marseille, blink | 9 | 9 | 9 | 9 | 9 | 8 | **53** |
| B | The satellite is nine times farther than Marseille, drawn to scale in one long scroll | 7 | 8 | 7 | 6 | 7 | 10 | 45 |
| C | Your mother's voice is in a thread thinner than her hair | 8 | 7 | 9 | 6 | 7 | 8 | 45 |
| D | The shark on trial: who cuts the internet? | 8 | 8 | 8 | 7 | 7 | 7 | 45 |
| E | You stand on the beach; the internet passes under your feet | 7 | 8 | 8 | 6 | 7 | 7 | 43 |
| F | How much of the world's traffic passes the Red Sea | 6 | 7 | 7 | 5 | 6 | 9 | 40 (numbers disputed, dropped) |
| G | The telegraph road of 1859 is still the internet road | 6 | 6 | 7 | 5 | 7 | 7 | 38 |

Choice: **A**. It breaks a belief in the first frame, C and D fit inside it as stations on the road, and the ending is a test that the viewer does with their own body, which only works if they watch again.

## Why a voice

It is an explainer ride at speed. The eye is busy with the road, so the ear carries the facts (garden hose, about 4,000 km, the net) and the screen carries the turns of the story. Muted, the screen text alone tells the story, except the size of the cable and the net.

- The owner rejected the first voice (takes a and b) on 2026-12-23 and chose two new ones. This film uses Layan.
- Tool: `python engine/tools/say.py ... --voice layan`, 1,874 of 5,000 characters used in all.
- The picture was already locked, so each sentence was cut out and laid on its picture. Nothing is stretched. Layan speaks more slowly than the first voice, so the text went from 42 words to 36.
- Changed: «لا.» is out (the picture falls there anyway). «تدخل كيبل» became «في كيبل», «وتمشي» became «تمشي». «حوالي أربعة آلاف كيلو» and «وكم أخذت؟» are out, because the screen already shows both. «قبل ما تفتح عينك.» now comes after «راحت» and «ورجعت.», so the voice ends the sentence that the screen began.
- Four takes are used: most lines from layan-f, the first line from layan-a, the Red Sea line from layan-e (it ends like an answer), the cable line from layan-d (the speech check heard «قد» correctly there).
- The accent is **not verified**. The maker cannot hear. The owner has to listen.

## Beat by beat

| beat | s | on screen | voice | what happens |
|---|---|---|---|---|
| 0 | 0.0 | رسالتك ما تطلع / للفضاء. | تحسب رسالتك تطلع للفضاء؟ | A satellite hangs over the Earth. The green light rises like a coaster, turns below the satellite and falls back. |
| 3.5 | 1.6 | تنزل | تنزل للبحر الأحمر. | We go over the top and drop 35,786 km. The word overtakes us and hits the water first. |
| 7 | 3.3 | تحت البحر. | من جدة. | Through its rings, off Jeddah. The words sink after us. |
| 10 | 4.7 | | في كيبل قد خرطوم الحديقة. | The road ends in a cut cable. One layer on every beat: plastic, copper, steel, glass. |
| 14.4 | 6.8 | هذي شعرة. | تمشي في قزاز. | We step out of the fibre sideways. The huge log above it is a hair, to scale. |
| 17 | 8.0 | وهذا طريقها. | أنحف من شعرتك. | The green core is the road. |
| 19 | 8.9 | | | Back into the glass, through a repeater, into the open Red Sea. |
| 22 | 10.3 | ومين يقطعه؟ | يقولون القرش يقطعه. | A note rides along: رسم توضيحي، والأعماق مكبّرة. |
| 25 | 11.7 | القرش؟ | | The shark comes over us. |
| 27 | 12.7 | بريء. | مظلوم. | The word turns over and the shark swims away. |
| 29.5 | 13.8 | هذي اللي تقطعه. | مرساة سفينة. أو شبكة صيد. | A hole in the sound, then the anchor lands on our road and bends it. A net drags past. |
| 33.75 | 15.8 | عبر مصر | | We jump over it and cross Egypt by land. |
| 35 | 16.4 | 2000 كم، 3000 كم، 4000 كم | | The race under the Mediterranean. Each number stands at its true place on the road. |
| 39 | 18.3 | وصلت / مرسيليا. | ووصلت فرنسا. | Out of the water. The first daylight in the film. |
| 41.7 | 19.5 | كم ثانية / أخذت؟ | | |
| 43.9 | 20.6 | ارمش. | ارمش. | The picture itself closes its eye. |
| 45.5 | 21.3 | (dark) | | **The surprise.** A green streak crosses behind the lids. |
| 46.25 | 21.7 | راحت / ورجعت. | قبل ما تفتح عينك. | The eye opens on the whole road, and the light has already been there and back. |
| 49 | 23.0 | | | The cable leaves the map and draws the FortuneCode mark. |
| 52 | 24.4 | FortuneCode | | Lockup. |

Voice: 36 words. No offer, price, phone, link or call to action.

## The signature move

The film blinks. The frame closes like the viewer's own eyelids, the message crosses once in the dark, and the eye opens on the finished trip. Everything before it is one ride whose rail is the camera's own future path, so the green line is always exactly where we are going.

## Decisions taken alone

- No thumb or fingerprint at the start or end, although the brief suggested "from thumb to thumb": film 021 uses a fingertip. The shot runs from the satellite to the mark.
- The bigger surprise (the blink) is at 83 % and the smaller one (the anchor) at 54 %. The brief asks for 60 to 75 %. The blink needs the full road before it.
- Marseille is named on screen, France in the voice, so the two do not repeat each other.
- Depth is stretched and objects are not to scale, and the film says so.
- No cable operator is named, and no recent cable cut is mentioned.
