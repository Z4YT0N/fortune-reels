# Sources

Every fact on screen or in the voice, with what was read. Checked 2026-12-22.

## 1. A phone photo holds about 1/50 of a second (as an average)

- **LAION-Mobile**, 935,399 real phone photos with their camera data. https://huggingface.co/datasets/laionmobile/laion-mobile
  (paper: arXiv 2609.11134). Counted by us with the dataset server's filter on the exposure field, photos dated 2019 or
  later (344,681): the mean lies between 0.0203 and 0.0237 s, that is about 1/46 s; the median is 1/100 s. A second count
  with wider steps gave 0.0167 to 0.0234 s. All years: median 1/60 s.
- **How-To Geek**, "What is shutter speed?" https://www.howtogeek.com/300641/what-is-shutter-speed: "it will try and use a
  shutter speed of between about 1/30th of a second and 1/500th of a second most of the time." 1/50 lies inside this range.
- Weaker support, not needed for the claim: a photographer's own count of 7,000 photos on 365project (most used: 1/60,
  1/80, 1/100).

**How it is said:** «حوالي». It is an average. A photo in daylight is much shorter, a night photo much longer.

## 2. A thousand photos hold about 20 seconds

Our own sum: 1,000 x 1/50 s = 20 s. With the measured mean: 20.3 to 23.7 s. Both are below the length of the film (26 s).

## 3. "A thousand photos"

A round number, not a claim about how many photos anyone has. Published counts for one phone vary a lot: 952 (Avast), 1,598
(KDWB, 2025-02-18), 2,795 (Mixbook). A viewer with another number can divide by 50; the caption asks for it.

## 4. Relatives of the idea, for honesty

- Robert Doisneau: "A hundredth of a second here, a hundredth of a second there – even put together they still only add up to
  one, two, perhaps three seconds, snatched from eternity." (The New World, article on Robert Doisneau)
- Nature Photographers Network, "2 minutes and 29 seconds": one member added up the exposures of 102 favourite photos.
  https://community.naturephotographers.network/t/2-minutes-and-29-seconds/29512
- MoSculp (MIT): sculptures of human movement along time. The technique in the picture is old; no code or model was used.

## What the picture simplifies

- **To scale:** the thickness of a card (1/50 s), the stack (20 s), the ruler on the floor, the phone's speed along the
  stack, the clock on the phone (the film's own time).
- **Not to scale:** the distance between two photos. The film says so on screen: «المسافات للتوضيح».
- A phone may merge several frames into one photo. The number in the photo's data is the exposure of its main frame.
- Videos and Live Photos are not counted.
