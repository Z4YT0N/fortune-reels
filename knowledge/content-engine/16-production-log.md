# 16. Production log (what was made, where it is, what the owner said)

Add a row for each finished piece. Newest batch at the top.

## 2026-12-24 · «الزجاج الغامق ما يعني غرفة أبرد» (034), for ألمنيوم نظم أمان
- **Owner:** gave the client's 86-second video of seven still slides about choosing Guardian glass: «عاوز اعمل الفيديو ده تاني بس بطريقك لألمنيوم نظم امان… اعمل كل حاجه من جديد الاسكربت والموشنز وكل حاجه والصوت والانيميشن والساوند افكتس الخفيفه وكل حاجه».
- **Piece:** 37.2 s, 1080x1920, 30 fps, one room, no cuts, voice Fahad. The first script on his six beats. The sun writes the words on the floor, aluminium slats turn the page, a heat camera shows that the darker glass lets in more heat (27 % against 22 %), the window opens into its layers.
- **How:** a path tracer for one room with one window (`reels/034-alumaman-glass/js/gl.js`), textures from Flow (3 pictures, 0 credits), our own score.
- **To check before publishing:** the four Guardian numbers (`SOURCES.md` there).
- **Desktop:** `Desktop/alumaman/2026-12-24-glass/`. Sent to the owner only. Not published.
- **Verdict:** pending.

## 2026-12-24 · «نفس الزر» (032), the Flow test
- **Owner:** «عاوز نجرب نعمل فيديو موشن ونستخدم فيه اسيتس وصور نعملها ب flow… نشوف هيحسن النتايج اكتر ولا لا».
- **Piece:** 22.5 s, 1080x1920, 30 fps, no cuts, no voice. «موافق» from 1985 to 2025: pressed a million times, never read. The camera falls into the fine print, and clause 47 makes whoever was sent the video pay for dinner. Two cuts with the same motion and sound: `art=flow` and `art=code`.
- **My answer:** Flow is clearly better on materials, code on text, motion, exact colour and patterns. Use both. Details: `reels/032-same-button/REVIEW.md`.
- **Cost:** 8 Flow pictures, 0 credits, through our server.
- **Desktop:** `Desktop/flow-vs-code-2026-12-24/`. Sent to the owner only. Not published.
- **Verdict (2026-12-24):** «انا عندي تعليق بس ان كل الحاجات اللي انت ارسلتها عباره عن كرينج فالاسكريبت». It covers all films so far, not only this one. No objection to the picture.
- **After it:** 033 `reels/033-button-no-script/`, 11.5 s, a loop. The same button and years with no script: the label, the year, the logo. Desktop: `Desktop/button-no-script-2026-12-24/`. Verdict: pending.

## 2026-12-22 · Ten viral films, ten makers (022 to 031)
- **Owner:** «عاوز اعمل ١٠ ايجنتس كل واحد يدور علي فكره تڤايرل… وانيميشنز تكون جديدة عالعين», then «كل ايجنت يشتغل علي اوبس اكسترا هاي ويعمل بنفسه», «عادي نقلد بس بطريقتنا», «استخدم الفن لابس في الفويس اوفر لو محتاجة».
- **How:** ten Opus agents, each on one territory: research, script, picture, sound, render. Brief and trend data: `motion-vault/viral-2026-12-22/`. I reviewed drafts and finals. No AI video.
- **Desktop:** `Desktop/ten-viral-reels-2026-12-22/`. Sent to the owner only. Not published.
- **Verdict (2026-12-23):** «كلهم فيديوهات خطيرة… الافكار والتنفيذ روعه ولا غلطه», with two faults: the voice («الفويس اوفر مش مظبوط نهائي بجد سيئ») and the topics («ملهاش اي علاقه بمجالنا قطه بتلعب وعربيات ماشيه… متكونش بتبيع تكون بتبهر بس»). So the craft is the bar, the old voice clone is out, and the next topics come from our field. From six voice samples he picked 3 (Fahad) and 6 (Layan): `engine/tools/say.py --voice fahad|layan`.
- **After the verdict:** 025 and 028 get Layan, 026 and 029 get Fahad. 023, 030 and 031 have no voice. Eight new ideas from our field: `Desktop/reel-ideas-2026-12-23/`, waiting for his choice.
- **028 «الأقرب، مو الأصح»** (`reels/028-nearest-word/`, 25 s, voice): three quick questions, then «وش تشرب البقرة؟». The viewer says «حليب», and that is how an AI makes its mistakes: the nearest word, not the right one. Words are made of 7,000 threads of light. QA clean, web copy −14.6 LUFS. Accent not verified.
- **025 «رسالتك ما تطلع للفضاء»** (`reels/025-red-sea-ride/`, 25.8 s, voice): one unbroken shot, the camera is the message. It falls from the satellite into the Red Sea at Jeddah, rides inside the cable over real NOAA relief, clears the shark, blames the anchor, crosses Egypt and lands in Marseille. Then «ارمش.»: the picture blinks and the light has already been there and back. −14.0 LUFS. Weak: the Mediterranean race is dense; the voice is only 4 to 5 dB above three hits; accent not verified.
- **027 «وش فيه قدام؟ ولا شي»** (`reels/027-phantom-jam/`, 27.5 s, no voice): a jam with no cause. The road is a ring that rises on its own history, so the jam becomes a wave you can see in the wall. One car driven by code keeps a gap («مســـافة» stretches) and the wave dies in green. From above, the road is the FortuneCode mark. Real simulation (21 cars, published model). «تزيد؟ / تخف؟» left the safe zone in the first final (34 and 1012 px) and were moved in with a 60-frame patch instead of a full render.
- **022 «وقّف الفيديو تختفي القطوة»** (`reels/022-qatwa-dots/`, 25 s, no voice): a cat made of dots on a field of the same dots. It exists only while it moves: pause or take a screenshot and it is gone. Then its tail gives it away, the dots fall and it was «قدامك طول الوقت». I checked it with an optical-flow map: the cat is clear in motion and absent in every still, also after harsh compression. The maker found that untagged BT.601 frames make the brand green dark on phones (184 in place of 219).
- **026 «علامة وحدة خوّفت قوقل من النت كله»** (`reels/026-one-slash/`, 27.3 s, voice): on 31 January 2009 one «/» entered Google's list of dangerous sites and every result became dangerous, Google included. The slash is the first domino of 81,194; the falling field writes the story from above and the last piece is google.com. Then it all rewinds. The slash becomes the clover. Accent not verified.
- **031 «١٠٠٠ صورة أقصر من هالفيديو»** (`reels/031-thousand-photos/`, 26 s, voice): a phone photo holds about 1/50 s, so a thousand hold about 20 s, less than the film itself. A person's movement is one white body along time, a photo is a card exactly 1/50 s thick, and the stack of 1,000 becomes the film's own progress bar: the photos run out at second 20 and the film goes on. The figure becomes the clover on the phone. The number is an average (exposure data of 344,681 phone photos). Accent not verified.
- **030 «أرقام الغبار»** (`reels/030-dust-digits/`, 27.9 s, no voice): tilt your head right and ٢ ٣ become 2 3. The phone's digits are not English: they started in India, Arabs wrote them on a dust board and called them «ḥurūf al-ghubār», and wiping the dust off a phone shows them under the glass. Real sand height field in our own WebGL renderer, one green ball draws, digs, turns and wipes. The head-tilt likeness is shown as a likeness, not as a proven origin. Sources: MacTutor, Kunitzsch, Smith and Karpinski. Weak points: nobody explains the old shapes of 4 and 5; the first line leaves the safe margin by 20 px during the lean.
- **024 «هذي مو مدينة»** (`reels/024-not-a-city/`, no voice, loops): a city at night, but the ruler says 200 nanometres. Every building is a transistor. The view multiplies by 64 four times, becomes a chip the size of a fingernail, then a phone on a rug, a room, a roof, and at last a real city: the first line comes back without «مو» and the film loops. One unbroken zoom of about nine decades in our own WebGL path. In our field and nothing sold: the subject the owner asked for on 2026-12-23. Weak points: the disclaimer touches the right edge of the safe zone, and the buildings are an imagined shape at a true scale (said on screen).
- **023 «العدسة المعلّقة»** (`reels/023-loose-lens/`, 26.8 s, no voice): shake your phone and something knocks. It is not broken: the camera lens hangs free, and when you open the camera the magnets catch it and it goes quiet. The viewer can test it during the film. A phone cut open by a green plane while it shakes, modelled in Blender and rendered on the GPU, 805 frames. Sources: Samsung, 9to5Google, BGR, a patent. The film says on screen that it holds for phones with an optical stabiliser and that the movement is enlarged. Weak points: the camera is nearly still from 9.9 to 22.2 s; parts of «عشان يدك تهتز» show inside the phone for two or three frames while they fall.
- **029 «كيبوردك يغشّك!»** (`reels/029-cheating-keyboard/`, 25.8 s, Fahad): you press ط and the phone writes ك, because the touch area of the letter it expects grows while the picture of the key stays the same. The hidden areas are one soft green body on a 3D Arabic keyboard, with a glass finger and its print. Without the help, «احبك» becomes «احبط» and gets read. In our field, nothing sold. Sources: an Apple patent and a Microsoft paper; the film says «رسم توضيحي». Weak points: the «احبك / احبط» pair is not tested on a real phone, and the caption asks the viewer to try it; the plain keyboard from 10.4 to 12 s is the quietest part. A voice-free copy exists. Accent not verified.

## 2026-12-22 · «تحت الزر», no selling, back in the look of 019
- **Owner:** on 020, «حلو اوي اوي بس مش زي الاولاني خالص وملوش اي علاقة بفورتشن كود». So: the 019 look, a subject from our own work, still no selling.
- **Piece:** 23.5 s, 1080x1920, 30 fps, no cuts. A green dot hits «اطلب», time stops, the button opens into four sheets (lock, fingerprint, code, data), the dot falls through them and shoots back up. Then the same trip runs at its real speed, 0.80 s. The dot draws the clover and writes «أنت تشوف الزر. وإحنا نبني اللي تحته.» No offer, price, phone, link or call to action. Source: `reels/021-under-the-button/`.
- **How:** the 019 engine plus a small 3D space for stacked interface sheets (`js/space.js`). No AI video, no credits.
- **Desktop:** `Desktop/reel-under-the-button-2026-12-22/`. Sent to the owner only. Not published.
- **Verdict:** pending.

## 2026-12-22 · «النقطة», a piece with no selling at all
- **Owner:** «عاوز اعمل حاجة تانيه مفهاش بيع خالص وتكون اقوي من دي كمان» (right after 019 «طلب الفجر»).
- **Piece:** 26.4 s, 1080x1920, 30 fps, seamless loop. بيت, بنت, نبت and ثبت are one line in IBM Plex Sans Arabic; only the dots differ. The line never changes, the green dots move, and each word becomes the thing it names. Ends on «الفرق نقطة.». No logo, phone, link or call to action. Source: `reels/020-nuqta/`.
- **How:** our own path tracer in WebGL2 (`js/gl.js`), so the light, the reflections and the motion blur are computed, not drawn. No AI video, no credits.
- **Desktop:** `Desktop/reel-nuqta-2026-12-22/`. Sent to the owner only. Not published.
- **Verdict (2026-12-22):** «حلو اوي اوي بس مش زي الاولاني خالص وملوش اي علاقة بفورتشن كود». He likes the craft, but it left the look of 019 and says nothing about FortuneCode. Do not use it as the pattern for brand pieces.

## 2026-12-22 · SaaS-style motion, first piece («طلب الفجر»)
- **Why:** the owner rejected three samples (site showcase, before/after, meme hook) and asked for clean SaaS-style motion with new moves, strong VFX and SFX.
- **Piece:** 24 s, 1080x1920, 30 fps, no cuts. The last zero of ٣:٠٠ (a dot in Arabic) becomes every object in the story. Source: `reels/019-saas-dawn-order/`.
- **Desktop:** `Desktop/reel-saas-2026-12-22/` (master, web copy, cover, caption). Sent on WhatsApp as media and document. Not published.
- **Checks:** engine QA has no failures, -14.1 LUFS, true peak -1.2 dBTP. The sound was measured, not heard: it needs his ear.
- **Trap found:** `background-clip: text` cuts the dots of a final «ي» when the box is shorter than .52em under the baseline. In a flex row, stretch shrinks the box again, so set `align-items: flex-start`.
- **Verdict:** pending.

## Batch 1: first 10 days of the November plan (Nov 7–16), made 2026-11-07
- **Desktop:** `C:/Users/Mahmoud/Desktop/first10/`. The Nov 7 reel is at `Desktop/reel-nov07-gallery-showreel.mp4`.
- **Drive:** https://drive.google.com/drive/folders/1o3iKpIWsJCsyVYqkS0DqbxC6IcDWzvtY (uploaded 2026-11-08).
- **WhatsApp:** every piece was sent as media and as a document.

| Date | Platform | Piece | Source folder | Status |
|---|---|---|---|---|
| Nov 7 | IG reel | Gallery 34 MB → 140 KB, showreel style | `reels/008-nov07-gallery-showreel/` | Owner: «حلو». New number on the end card. |
| Nov 8 | LinkedIn static | Gallery | `content/2026-11-first10/statics/` (`li-1108-gallery`) | Sent, no verdict yet |
| Nov 9 | IG reel | «الموقع الفخم لازم يكون بطيء؟» ROAR, 27.3 s | `reels/013-nov09-roar/` | Sent. Replaces 009 (showreel). The 613 line was removed. |
| Nov 10 | LinkedIn carousel | Six steps (method) | `content/2026-11-first10/carousels/six-steps/` | Sent |
| Nov 11 | IG carousel | Five questions | `carousels/five-questions/` | Sent. Slide 7 ownership wording needs OK. |
| Nov 11 | LinkedIn static | Scope | `statics/` (`li-1111-scope`) | "'Done' is what both sides signed" needs OK |
| Nov 12 | LinkedIn video | Gallery motion | `reels/012-li-nov12-gallery-motion/` | "Opens instantly" needs OK |
| Nov 14 | IG reel | Security audit, 14 issues, ROAR, 28 s | `reels/014-nov14-roar/` | Sent. Replaces 010. One shot is a reverse playback. «الفورم/هيدرز» in the voice needs OK. |
| Nov 15 | LinkedIn carousel | Audit 14 | `carousels/audit-14/` | Sent |
| Nov 16 | IG reel | JS 2.2 → 1.2 MB, video 2 MB → 613 KB, ROAR, 31 s | `reels/015-nov16-roar/` | Sent; the preview arrived 3× (retries); the document is a 28 MB lighter copy. «٤٫٢ ميجا» needs OK. The 613 test clip was sent. |
| Nov 7–16 | IG stories | Stories set | `content/2026-11-first10/stories/` | Sent |

**Credits:**
- The Nov 16 ROAR reel used about 75 Flow credits (video) plus 12 images.
- Flow balance before the ROAR reels: 983.
- Kling: 0 credits. Gemini: monthly cap reached.

**Lessons from this batch** (already in the rules):
- no client names;
- Gulf hooks;
- the new number;
- media + document delivery;
- ROAR plus AI video as the default;
- the 613 ear-check;
- Zain tails go in Plex lines;
- Flow in 3 parallel tabs;
- WhatsApp documents over 40 MB go as a lighter copy;
- Drive upload by CDP drag-and-drop.

## Alum Aman (client pitch), 2026-11-08
- **Reel 016:** the ألمنيوم نظم أمان test reel, ROAR style, 35 s.
  - Source: `reels/016-alumaman-test-roar/`.
  - Desktop: `Desktop/alumaman/`.
  - Drive: https://drive.google.com/drive/folders/1G44IqKlpxOumvl5WUCTna9tSq-lcuBdu
- **Credits:** about 120 Flow credits.
  - 3 shots went through flow-direct (15 each).
  - 5 shots went through the old UI path.
- **Sent:** to the owner only (WhatsApp 3EB0C6BEEC8D3A333000D2 and 3EB0F06FA63ADDD1EFCC21).
- **Owner verdict (2026-11-08): REJECTED.** «شوية لقطات ai ملهاش علاقة ببعض وشوية Text ملوش أي علاقة والنطق… بايظ… رخيصة». Lessons are in memory `feedback-reel-016-rejected-ai-slop` and in rules.md §10.
- **Still open:**
  - real project photos (the montage uses stock-looking site images);
  - OK on «كل شي مكتوب بالعقد», «ونركب في المنطقة الشرقية» and the EPDM line.
- **Reel 018:** Alum Aman in the reel-006 style (Fortune collage plus kinetic type).
  - The owner approved the checkpoint: «حلو فشخ».
  - Final: `reels/018-alumaman-collage/alumaman-collage.mp4`, 30.3 s, 120 fps render with tmix, -14.3 LUFS.
  - 75 Flow credits, all through flow-direct.
  - Sent to the owner (media plus a lighter document copy). Desktop copy: `Desktop/alumaman/2026-11-08-alumaman-collage.mp4`.
  - Waiting for his verdict and his ear on the sound.
