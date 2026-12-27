"""Cars on the Sioux Falls road network drive to the nearest charger. What happens to the voltage there?

Each station hangs on one bus of the 33-bus feeder. Cars start at junctions in proportion to
the trip table of the network and take the shortest route (free-flow time) to a charger.
"""
import heapq
import numpy as np
from evening import rng
from feeder import N, load_flow

# junction, junction, free-flow time in minutes
ROADS = [(1, 2, 6), (1, 3, 4), (2, 6, 5), (3, 4, 4), (3, 12, 4), (4, 5, 2), (4, 11, 6), (5, 6, 4), (5, 9, 5), (6, 8, 2),
         (7, 8, 3), (7, 18, 2), (8, 9, 10), (8, 16, 5), (9, 10, 3), (10, 11, 5), (10, 15, 6), (10, 16, 4), (10, 17, 8),
         (11, 12, 6), (11, 14, 4), (12, 13, 3), (13, 24, 4), (14, 15, 5), (14, 23, 4), (15, 19, 3), (15, 22, 3),
         (16, 17, 2), (16, 18, 3), (17, 19, 2), (18, 20, 4), (19, 20, 4), (20, 21, 6), (20, 22, 5), (21, 22, 2),
         (21, 24, 3), (22, 23, 4), (23, 24, 2)]
# trips per day starting at junctions 1 to 24, hundreds
TRIPS = [88, 40, 28, 116, 61, 76, 121, 167, 162, 452, 223, 139, 146, 141, 214, 261, 234, 48, 128, 185, 110, 244, 145, 77]
STATIONS = {"A": (16, 18), "B": (24, 25), "C": (1, 22)}      # name: (junction, bus)
PLUGS, KW, LIMIT, CARS = 6, 50, 0.90, 12


def minutes(start):
    """Shortest time from one junction to every junction (Dijkstra)."""
    best, heap = {start: 0}, [(0, start)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > best[u]:
            continue
        for a, b, m in ROADS:
            w = b if a == u else a if b == u else None
            if w and d + m < best.get(w, np.inf):
                best[w] = d + m
                heapq.heappush(heap, (d + m, w))
    return best


def evening(seed, cars=CARS):
    """List of (start junction, station, waits?, voltage at A, B, C after the car has arrived)."""
    r = rng(seed)
    taken = {j for j, _ in STATIONS.values()}
    w = [0 if j + 1 in taken else t for j, t in enumerate(TRIPS)]
    on, out = dict.fromkeys(STATIONS, 0), []
    for _ in range(cars):
        x, n = r() * sum(w), 0
        while x >= w[n]:
            x -= w[n]
            n += 1
        d = minutes(n + 1)
        to = min(STATIONS, key=lambda s: d[STATIONS[s][0]])
        waits = on[to] >= PLUGS
        on[to] += not waits
        ev = np.zeros(N + 1)
        for s, (_, bus) in STATIONS.items():
            ev[bus] = on[s] * KW
        v, _ = load_flow(1.0, ev)
        out.append((n + 1, to, waits, [abs(v[bus]) for _, bus in STATIONS.values()]))
    return out


if __name__ == "__main__":
    runs = [evening(s) for s in range(1, 1001)]
    for i, s in enumerate(STATIONS):
        n = np.array([sum(c[1] == s for c in r) for r in runs])
        v = np.array([r[-1][3][i] for r in runs])
        print(f"Station {s}: {n.mean():.1f} of {CARS} cars, final voltage {v.mean():.3f} pu, below {LIMIT} in {np.sum(v < LIMIT)} of 1000 evenings")
