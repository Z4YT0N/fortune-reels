# Sources

Each on-screen claim, the exact wording, and two independent sources. Read on 2026-12-22.

## 1. A jam can have no cause ahead («وش فيه قدام؟ ولا شي.»)

- **Sugiyama et al. 2008, New Journal of Physics 10, 033001** (peer reviewed, experiment with real cars on a ring road). https://iopscience.iop.org/article/10.1088/1367-2630/10/3/033001
  Quote: "a bottleneck is only a trigger and not the essential origin of a traffic jam."
- **MIT, Department of Mathematics, traffic modeling group.** https://math.mit.edu/traffic/
  Quote: "jams that arise in the absence of any obstacles."

Limit: the road must be busy enough. On an empty road one brake tap does nothing. The film shows a busy closed road (21 cars on 245 m).

## 2. One touch of the brakes can stop everybody behind («واحد لمس الفرامل. لمسة وقّفت الكل.»)

- **Sugiyama et al. 2008** (above). Quote: "Even a tiny fluctuation grows larger and then the homogeneous movement cannot be maintained. Finally, a jam cluster appears and propagates backward like a solitary wave."
- **IOP / EurekAlert and ScienceDaily, 4 March 2008**, on the same experiment: 22 cars, a 230 m ring, asked to drive at 30 km/h. Quote: "the cumulative effect of gentle braking rushes back over drivers like a wave and leads to a standstill."
- **MIT group** (above), independent model work. Quote: "small perturbations amplify".

«الكل» is the wave passing through every car in turn, not all cars at the same moment. In the film's simulation every car is slowed to about 1.6 m/s when the wave reaches it.

## 3. One more car, driven by code, and the jam goes («نزيد سيارة يسوقها كود», «ومشى الكل»)

- **Stern et al. 2018, Transportation Research Part C 89, 205–221** (arXiv 1705.01693), field experiments with 21–22 real cars on a 260 m ring. https://arxiv.org/abs/1705.01693
  Quotes: "Once one vehicle is activated to be autonomous [...] the traffic waves are dissipated." and "Compared to when waves are present, the Lagrangian control results in up to 40% less fuel consumption, and a throughput increase of up to 15%". In experiment C "one vehicle was added for this experiment".
- **University of Illinois, Civil and Environmental Engineering**, news of the study. https://cee.illinois.edu/news/experiments-show-few-self-driving-cars-can-dramatically-improve-traffic-flow
  Quote: "with as few as 5 percent of vehicles being automated and carefully controlled, we can eliminate stop-and-go waves".
- **Cui, Seibold, Stern, Work 2017, IEEE Intelligent Vehicles Symposium**, https://lab-work.github.io/download/Cui2017.pdf : background, not evidence. It gives the car-following model used here and studies whether one automated car can stabilise the flow without changing how the others drive, and where that stops working (noise). Read as a search summary and in the model equations, not cover to cover.

The two describe the same experiment; the paper is peer reviewed. The simulation in this folder (`tools/sim.mjs`) reaches the same result by calculation, and the MIT CSAIL group (claim 4) reaches it with a different method.

## 4. A gap in front helps everybody («خلّ مسافة. نوصل كلنا أسرع.»)

- **Stern et al. 2018** (above), experiment A. Quote: "Because the average velocity of traffic on the ring is also increased, the throughput on the roadway increases by 14.1%". The controller is a car that drives at a steady speed and lets the gap in front take the wave (section on FollowerStopper, equations 1 and 2).
- **University of Illinois** (above). Quote: "by controlling the pace of the autonomous car, [...] able to smooth out the traffic flow for all the cars".
- **MIT CSAIL, 14 December 2017, on Berthold Horn and Liang Wang's journal article** (independent group, a different method). https://www.csail.mit.edu/news/improving-traffic-tailgating-less
  Quote: "if drivers all keep an equal distance between the cars on either side of them, such 'perturbations' would disappear as they travel down a line of traffic, rather than amplify to create a traffic jam". The same page says drivers could get where they are going twice as quickly; that is the team's own projection and is not used in the film.

Limit: this is true where stop-and-go waves form. It is not a claim about crashes, road works or a road that is simply full. The film says it over a busy ring, never as a general traffic rule.

## The simulation (labelled on screen: «محاكاة مسرّعة»)

`tools/sim.mjs`, no random numbers, no hand-made motion. 21 cars, 245 m, car-following model OV-FTL (Cui et al. 2017). Car 0 brakes at 2.5 m/s² for one second. The 22nd car uses FollowerStopper (Stern et al. 2018, equations 1 and 2).

| Case | Mean speed | Difference between fastest and slowest |
|---|---|---|
| Even flow before the touch | 8.26 m/s | 0 |
| Jam, 21 cars | 6.64 m/s | 8.0 m/s |
| 22 cars, one driven by code, after the wave has gone | **7.41 m/s** (+11 %) | 0.26 m/s |
| 22 cars, all ordinary drivers | 6.17 m/s | 8.2 m/s |
| Nobody joins | 6.65 m/s | jam stays |
| Nobody brakes | 8.26 m/s | no jam ever |

Not to scale on purpose: the height of the woven wall is time (0.8 m for each second), and the road is the FortuneCode mark.
