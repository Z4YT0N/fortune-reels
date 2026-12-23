# Sources

Everything on screen that is a fact, and where it comes from. Read on 2026-12-22.

## 1. «١٩ مليار»: a phone chip with 19 billion transistors
The chip whose size and count the model uses is the A17 Pro (iPhone 15 Pro, 2023). It is not named in the film, and no logo is shown.

| Source | Quote |
|---|---|
| [Tom's Hardware](https://www.tomshardware.com/news/apple-a17-pro-3nm-iphone-15-pro) | "The A17 Pro boasts 19 billion transistors" |
| [9to5Mac](https://9to5mac.com/2023/09/12/iphone-15-pro-a17-pro-chip/) | "housing a total of 19 billion transistors" |
| [Notebookcheck](https://www.notebookcheck.net/Apple-A17-Pro-3-nm-SoC-announced-with-hardware-accelerated-raytracing-and-10-Gbps-USB-3-0-support.749020.0.html) | "from 16 billion on the A16 Bionic to 19 billion" |
| [Wikipedia, Transistor count](https://en.wikipedia.org/wiki/Transistor_count) | table row: 19,000,000,000 |

All of these repeat the maker's own figure. Nobody outside counts transistors, so this is as good as the number gets.

## 2. «وكلها قد ظفرك.»: the chip is the size of a fingernail
| Source | Quote or value |
|---|---|
| [iphone-mania, die photos by Kurnal](https://iphone-mania.jp/?p=606151) | A17 Pro: 13.27 mm x 8.59 mm, 114.0 mm² |
| [TweakTown, die photos by High Yield](https://www.tweaktown.com/news/100836/) | "103.8mm²" |
| [Archives of Plastic Surgery 2015;42(6):753](https://koreascience.kr/article/JAKO201505555993948.pdf), 300 volunteers | thumb nail 15.2 mm wide (men), 13.2 mm (women), about 14.7 mm long; index nail 12.3 / 11.1 mm wide, 13.0 / 12.1 mm long |
| [Flixxy, on the film by Epic Spaceman](https://flixxy.com/inside-a-smartphone-chip-the-size-of-manhattan.htm) | "smaller than a fingernail" |

The two measurements of the area disagree (103.8 and 114.0 mm²). So the film never states an area. Both fit inside a nail. The model uses 8.59 mm x 13.4 mm.

## 3. «ومثلها بجوالك الحين.»: there is one like it in your phone now
"One like it", not "this one". Other phone chips have the same order of transistors: Dimensity 9400, 29.1 billion ([Notebookcheck](https://www.notebookcheck.net/Mediatek-Dimensity-9400-Processor-Benchmarks-and-Specs.921380.0.html)); A16 Bionic, 16 billion (source 1, Notebookcheck). An older or cheaper phone has fewer. The film says "like it" and gives no number for the viewer's phone.

## 4. «كل بناية ترانزستور.» and the distance between them
| Source | Value |
|---|---|
| [WikiChip Fuse](https://fuse.wikichip.org/?p=7375) | 3 nm class process N3E: 48 nm gate pitch, 23 nm metal pitch, 26 nm fin pitch |
| [SemiWiki, IEDM 2022](https://semiwiki.com/semiconductor-manufacturers/tsmc/322688-iedm-2022-tsmc-3nm/) | 45 nm gate pitch for N3 |

The model puts one building every 48 nm. It is not tuned to that number: 27 x 42 blocks of 64 x 64 x 64 x 64 transistors on a chip 8.59 mm wide give a spacing of 47.996 nm once the streets between blocks are taken out.

Check by hand: 27 x 42 x 16,777,216 = 19.03 billion.

## 5. «٦٤ · ٤٬٠٩٦ · ٢٦٢٬١٤٤ · ١٦٬٧٧٧٬٢١٦»
Arithmetic: 64, 64², 64³, 64⁴.

## 6. The ruler
The bar is 800 of the 1080 pixels of the frame width, in the plane of the green light. It is computed from the camera on every frame, never typed. First frame 200 nanometres, last frame 200 metres: exactly 1,000,000,000 times.

## 7. «المقاسات حقيقية، والشكل تخيّلي»
Printed on the chip's carrier in the film. Sizes, spacing and counts are real. The look is not: a transistor is not a house with windows, it stands in the first layer of a chip with more than ten layers of wire above it, and the floor plan is our own drawing, not a copy of any chip.

## Myths avoided
- "3 nm transistor": 3 nm is the name of a process, not a size on the chip ([WikiChip Fuse](https://fuse.wikichip.org/?p=7375) lists the real distances, 23 to 48 nm). The film never says 3 nm.
- The famous zoom into an iPhone chip is a composite of several microscopes, not one shot ([New Atlas](https://newatlas.com/computers/iphone-chip-zoom-video/)). Ours is a model and says so.
