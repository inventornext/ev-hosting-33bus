# How many EVs can a feeder take?

A small study on the IEEE 33-bus test feeder. Cars arrive in the evening, plug in, and the voltage falls. Which bus gives way first, and how many EVs can each bus take?

**Try it in the browser:** https://inventornext.github.io/ev-hosting-33bus/

Press Start and watch the evening. Tap a dashed box to build another charging station. The picture shows five of the 33 buses (3, 6, 10, 14 and 18); the load flow solves all of them. The engineer's view has the feeder diagram, the voltage curve and the EV limit at each bus.

![One road, five houses](results/road.png)

## What it shows

![EV limit at each bus](results/ev_limit.png)

Bus 18, at the end of the feeder, takes 21 cars. Bus 6 takes 112. Same charger, same feeder.

![One evening](results/evening.png)

With 60 cars each at buses 18, 25 and 33 (25 points per station, 7.4 kW):

| | No control | Half-power rule |
|---|---|---|
| Lowest voltage | 0.895 pu | 0.904 pu |
| Time below 0.90 pu | 100 min | 0 min |
| Average time at station | 1.8 h | 2.5 h |
| Average time at bus 18 | 1.9 h | 3.3 h |

The simple rule protects the voltage, but drivers at the far end wait the longest.

## Run it

```
pip install -r requirements.txt
python evening.py
python plots.py
pytest
```

- `feeder.py`: feeder data, backward-forward sweep load flow, EV limit per bus
- `evening.py`: car arrivals, queues and the half-power rule
- `docs/`: the simple page and the engineer's view, which solve the same load flow in JavaScript

## Checks

- Base case: 202.68 kW loss and 0.9131 pu at bus 18, the published values for this feeder.
- The web page and the Python code are tested to give the same numbers.

## Limits of the study

- Voltage only. The test data has no line current ratings, so results close to the substation are too high.
- The limit is 0.90 pu. At full household load the feeder is already at 0.913 pu, so a 0.95 pu limit leaves no room even without EVs.
- Balanced three-phase feeder, unity power factor charging. Arrivals and the household load shape are assumed.

## Related paper

For coordinating stations through locational prices: G. K. Pandey and D. Das, "Decentralised dispatch of mobile energy storage using closed-form locational pricing in coupled traffic-power networks", *Journal of Energy Storage*, vol. 189, 126446, 2026. https://doi.org/10.1016/j.est.2026.126446. The method and code of that paper are not part of this repository.

Feeder data: M. E. Baran and F. F. Wu, "Network reconfiguration in distribution systems for loss reduction and load balancing", *IEEE Transactions on Power Delivery*, vol. 4, no. 2, 1989.
