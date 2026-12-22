# Sources

All pages were read on 2026-12-22. "Screen" is text the viewer reads, "voice" is text the viewer hears, "picture" is something drawn as a fact.

## 1. The message does not go up to space (screen, voice)

Claim: messages between countries travel through cables on the sea bed, not through satellites.

- ITU, 29 November 2024: "Submarine cables carry over 99 per cent of international data exchanges."
  https://www.itu.int/en/mediacentre/Pages/PR-2024-11-29-advisory-body-submarine-cable-resilience.aspx
- TeleGeography, *2023 Mythbusting, part 3*: asked whether submarine cables account for over 99 % of intercontinental data traffic, it answers "We can confirm that this is true".
  https://blog.telegeography.com/2023-mythbusting-part-3
- TeleGeography FAQ: "satellites account for just 0.37% of all U.S. international capacity".
  https://www2.telegeography.com/submarine-cable-faqs-frequently-asked-questions

Limit of the claim: it is about traffic between countries. A person on a satellite internet plan does send the first leg up to a satellite. A message to somebody in the same city does not cross the sea. The film shows one message, from Jeddah to Marseille.

## 2. The road: Jeddah, Red Sea, across Egypt by land, Mediterranean, Marseille (screen, voice, picture)

- Systems that link these places: AAE-1 (landings in Jeddah and Marseille) and IMEWE (Jeddah and Marseille, "terrestrial" link between Suez and Alexandria).
  https://www.submarinenetworks.com/en/systems/asia-europe-africa/imewe ,
  https://www.submarinenetworks.com/en/stations/asia/saudi-arabia
- The crossing of Egypt is on land: Telecom Egypt, *SEA-ME-WE 6 completes its two landings and crossing activities in Egypt*
  https://ir.te.eg/en/CorporateNews/PressRelease/221/SEA-ME-WE-6-Subsea-Cable-Completes-its-Two-Landings-and-Crossing-Activities-in-Egypt ;
  CSIS, *The Strategic Future of Subsea Cables: Egypt Case Study*
  https://www.csis.org/analysis/strategic-future-subsea-cables-egypt-case-study
- The line in the film follows the general corridor. It is not the exact track of one operator, and no operator is named.

## 3. "About four thousand kilometres" (voice), 2000 / 3000 / 4000 km marks (screen)

- The line drawn in the film is 4,162 km long (own calculation on the 28 way points in `js/route.mjs`, sphere of 6,371 km).
- The straight line between the two cities' airports is 3,951 km, so no cable can be much shorter.
  https://www.1flt.com/routes/oejn-lfml , https://www.airmilescalculator.com/distance/jed-to-mrs/
- Every number passes the camera where the drawn road has that length. That is why the voice says "about".

## 4. A cable the size of a garden hose (voice)

- UNEP / ICPC, *Submarine Cables and the Oceans: Connecting the World* (2009): "deep-ocean fibre-optic cables are no larger than 17-21 mm diameter, about the size of a domestic garden hose. Closer to shore ... a cable's diameter may increase to 40-50 mm".
  https://digitallibrary.un.org/record/681380/files/ICPC_UNEP_Cables.pdf
- TeleGeography FAQ: cables are "about as wide as a garden hose".
  https://www2.telegeography.com/submarine-cable-faqs-frequently-asked-questions

## 5. The glass is thinner than a hair (screen, voice, picture)

- The light runs in the core of a single-mode fibre: "core diameter between 8 and 10.5 µm and a cladding diameter of 125 µm".
  https://en.wikipedia.org/wiki/Single-mode_optical_fiber
- A human hair: 17 to 181 µm, collected measurements.
  https://hypertextbook.com/facts/1999/BrianLey.shtml
- In the shot the three widths are to scale: core 9, hair 80, glass around the core 125.
- Limit: "thinner than your hair" is true for the core, the part the light walks in. The whole glass thread (125 µm) is about as thick as a thick hair. That is why the screen says "and this is its road" on the green core only.

## 6. The shark is innocent (screen, voice)

- ICPC, reported by Fibre Systems: shark bites were under 1 % of all cable faults up to 2006, "Since then, no such cable faults have been recorded".
  https://www.fibre-systems.com/news/sharks-dont-dine-subsea-fibre-optic-cables-says-icpc
- TeleGeography: no cable fault from sharks since 2007.
  https://blog.telegeography.com/what-to-know-about-submarine-cable-breaks
- Lightwave, *Shark threat to submarine networks a bunch of jawing, says ICPC*.
  https://lightwaveonline.com/network-design/high-speed-networks/article/16651582/shark-threat-to-submarine-networks-a-bunch-of-jawing-says-icpc

"Innocent" is a joke in the size of the truth: sharks did bite some cables in the past.

## 7. An anchor or a fishing net (screen, voice)

- ICPC: "dragged anchors account for approximately 30% of incidents each year representing around 60 faults".
  https://iscpc.org/publications/icpc-viewpoints/damage-to-submarine-cables-from-dragged-anchors/
- UNEP / ICPC 2009: "ships' anchoring and bottom trawl fishing, which are together responsible for most submarine cable faults".
  https://digitallibrary.un.org/record/681380/files/ICPC_UNEP_Cables.pdf
- TeleGeography FAQ: about two thirds of all faults come from fishing and anchors.

The film does not say that the anchor alone is the first cause. It names both, and does not refer to any event, ship or country.

## 8. There and back before you open your eye (screen, voice)

- Light in fibre: about 5 µs for every km, close to 200,000 km/s. https://arxiv.org/abs/1811.10737
- A blink: 0.1 to 0.4 s. BioNumbers 100706, https://bionumbers.hms.harvard.edu/bionumber.aspx?id=100706 ; https://en.wikipedia.org/wiki/Blinking
- Calculation: 4,162 km x 5 µs = 21 ms one way, 42 ms there and back. The shortest blink is 100 ms.
- Limit: this is the travel of the light. A real message also waits in phones, routers and servers.

## 9. The world in the picture

- Relief of land and sea bed: NOAA NCEI, ETOPO 2022, taken through https://oceanwatch.pifsc.noaa.gov (public domain). The contour lines are real heights.
- Depth is stretched so that a viewer can see it (`drawn()` in `js/route.mjs`). The satellite, shark, anchor and net are much larger than life. The film says so on screen: «رسم توضيحي، والأعماق مكبّرة».
- The four layers of the cable (plastic, copper, steel wires, glass) follow the usual build of a deep-sea cable; their order and sizes are simplified.

## Checked and left out

- "17 % of the world's traffic goes through the Red Sea": sources disagree (17 %, 30 %, 90 % of Europe to Asia). Not used.
- Any cut that happened in the Red Sea in recent years: close to war and politics. Not used.
