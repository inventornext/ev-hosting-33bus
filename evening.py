"""One day of EV charging on the feeder, noon to noon, in 5-minute steps.

Cars arrive around 6:30 pm, take a free charging point or wait, and leave when full.
Two cases: no control, and a simple local rule (a station halves its power when
its own bus voltage is close to the limit).
"""
import math
import numpy as np
from feeder import N, load_flow

STEP_H = 5 / 60
STEPS = 288
# Household demand by clock hour, share of peak. An assumed shape, not measured data.
SHAPE = [.52, .47, .44, .43, .45, .52, .62, .70, .68, .64, .62, .62,
         .63, .62, .61, .63, .70, .84, .96, 1.0, .98, .90, .76, .62]


def rng(seed):
    """mulberry32, the same generator the web page uses, so both give the same cars."""
    a = seed & 0xFFFFFFFF
    def imul(x, y): return (x * y) & 0xFFFFFFFF
    def f():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = imul(a ^ (a >> 15), a | 1)
        t ^= (t + imul(t ^ (t >> 7), t | 61)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return f


def make_cars(n, seed):
    r = rng(seed)
    cars = []
    for _ in range(n):
        g = math.sqrt(-2 * math.log(1 - r())) * math.cos(2 * math.pi * r())
        hour = min(max(18.5 + 1.5 * g, 12.1), 35.0)      # clock hour, 24+ is after midnight
        cars.append([hour, 6 + 14 * r()])                # arrival, energy needed in kWh
    return sorted(cars)


def household(t):
    h = (12 + t * STEP_H) % 24
    a = int(h)
    return SHAPE[a] + (SHAPE[(a + 1) % 24] - SHAPE[a]) * (h - a)


def run(stations, cars=60, points=25, kw=7.4, limit=0.90, load=1.0, rule=False, seed=7):
    """stations: list of bus numbers. Returns a dict of time series and totals."""
    st = [dict(bus=b, todo=make_cars(cars, seed * 1000 + b), on=[], half=False) for b in stations]
    vmin, power, done, wait = [], [], 0, 0.0
    each = {b: [0, 0.0] for b in stations}
    for t in range(STEPS):
        now = 12 + t * STEP_H
        ev = np.zeros(N + 1)
        for s in st:
            while s["todo"] and s["todo"][0][0] <= now and len(s["on"]) < points:
                s["on"].append(s["todo"].pop(0))
            p = kw * (0.5 if s["half"] else 1)
            ev[s["bus"]] += p * len(s["on"])
            for c in s["on"]:
                c[1] -= p * STEP_H
            for c in s["on"]:
                if c[1] <= 1e-9:
                    done += 1
                    wait += now + STEP_H - c[0]
                    each[s["bus"]][0] += 1
                    each[s["bus"]][1] += now + STEP_H - c[0]
            s["on"] = [c for c in s["on"] if c[1] > 1e-9]
        v, _ = load_flow(load * household(t), ev)
        m = np.zeros(N + 1) if v is None else np.abs(v)
        if rule:
            for s in st:
                u = m[s["bus"]]
                s["half"] = u < limit + 0.010 if not s["half"] else u < limit + 0.020
        vmin.append(float(m[1:].min()))
        power.append(float(ev.sum()))
    below = sum(x < limit for x in vmin) * 5
    return dict(vmin=vmin, power=power, done=done, hours=wait / max(done, 1), below=below,
                station_hours={b: h / max(k, 1) for b, (k, h) in each.items()})


if __name__ == "__main__":
    for rule in (False, True):
        r = run([18, 25, 33], rule=rule)
        print("half-power rule" if rule else "no control     ",
              f"lowest voltage {min(r['vmin']):.4f}, {r['below']} min below limit, "
              f"{r['done']} cars charged, {r['hours']:.2f} h at the station on average")
        print("   by station:", ", ".join(f"bus {b} {h:.2f} h" for b, h in r["station_hours"].items()))
