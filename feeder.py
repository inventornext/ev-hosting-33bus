"""IEEE 33-bus test feeder (Baran and Wu, 1989) and a backward-forward sweep load flow."""
import numpy as np

BASE_KV = 12.66
BASE_MVA = 10.0
Z_BASE = BASE_KV**2 / BASE_MVA

# from bus, to bus, R (ohm), X (ohm), P (kW) and Q (kvar) at the "to" bus
LINES = np.array([
    [1, 2, 0.0922, 0.0470, 100, 60], [2, 3, 0.4930, 0.2511, 90, 40], [3, 4, 0.3660, 0.1864, 120, 80],
    [4, 5, 0.3811, 0.1941, 60, 30], [5, 6, 0.8190, 0.7070, 60, 20], [6, 7, 0.1872, 0.6188, 200, 100],
    [7, 8, 0.7114, 0.2351, 200, 100], [8, 9, 1.0300, 0.7400, 60, 20], [9, 10, 1.0440, 0.7400, 60, 20],
    [10, 11, 0.1966, 0.0650, 45, 30], [11, 12, 0.3744, 0.1238, 60, 35], [12, 13, 1.4680, 1.1550, 60, 35],
    [13, 14, 0.5416, 0.7129, 120, 80], [14, 15, 0.5910, 0.5260, 60, 10], [15, 16, 0.7463, 0.5450, 60, 20],
    [16, 17, 1.2890, 1.7210, 60, 20], [17, 18, 0.7320, 0.5740, 90, 40], [2, 19, 0.1640, 0.1565, 90, 40],
    [19, 20, 1.5042, 1.3554, 90, 40], [20, 21, 0.4095, 0.4784, 90, 40], [21, 22, 0.7089, 0.9373, 90, 40],
    [3, 23, 0.4512, 0.3083, 90, 50], [23, 24, 0.8980, 0.7091, 420, 200], [24, 25, 0.8960, 0.7011, 420, 200],
    [6, 26, 0.2030, 0.1034, 60, 25], [26, 27, 0.2842, 0.1447, 60, 25], [27, 28, 1.0590, 0.9337, 60, 20],
    [28, 29, 0.8042, 0.7006, 120, 70], [29, 30, 0.5075, 0.2585, 200, 600], [30, 31, 0.9744, 0.9630, 150, 70],
    [31, 32, 0.3105, 0.3619, 210, 100], [32, 33, 0.3410, 0.5302, 60, 40],
])
N = 33
PARENT = {int(r[1]): int(r[0]) for r in LINES}
Z = np.zeros(N + 1, complex)
LOAD = np.zeros(N + 1, complex)          # kW + j kvar, index = bus number
for f, t, r, x, p, q in LINES:
    Z[int(t)] = (r + 1j * x) / Z_BASE
    LOAD[int(t)] = p + 1j * q
ORDER = [int(r[1]) for r in LINES]       # every parent comes before its children


def load_flow(load_scale=1.0, ev_kw=None, tol=1e-9, max_iter=200):
    """Return (V, loss_kw). V[k] is the complex voltage of bus k in per unit.

    ev_kw: array of length 34 with charging power per bus (unity power factor).
    Returns (None, None) if the sweep does not converge (voltage collapse).
    """
    s = LOAD * load_scale + (0 if ev_kw is None else ev_kw)
    s = s / (BASE_MVA * 1000)
    v = np.ones(N + 1, complex)
    for _ in range(max_iter):
        i = np.conj(s / v)
        for k in reversed(ORDER):        # backward: add up branch currents
            i[PARENT[k]] += i[k]
        new = v.copy()
        for k in ORDER:                  # forward: voltage drops
            new[k] = new[PARENT[k]] - Z[k] * i[k]
        err = np.max(np.abs(new - v))
        v = new
        if not np.isfinite(err) or np.min(np.abs(v[1:])) < 0.3:
            return None, None
        if err < tol:
            loss = sum(abs(i[k])**2 * Z[k].real for k in ORDER) * BASE_MVA * 1000
            return v, loss
    return None, None


def v_min(load_scale=1.0, ev_kw=None):
    """(lowest voltage, bus where it occurs)."""
    v, _ = load_flow(load_scale, ev_kw)
    if v is None:
        return 0.0, 0
    m = np.abs(v[1:])
    return float(m.min()), int(m.argmin()) + 1


def max_evs(bus, v_limit=0.90, load_scale=1.0, charger_kw=7.4):
    """Most EVs that can charge together at one bus with every bus at or above v_limit."""
    def ok(n):
        ev = np.zeros(N + 1)
        ev[bus] = n * charger_kw
        return v_min(load_scale, ev)[0] >= v_limit
    if not ok(0):
        return 0
    lo, hi = 0, 1
    while ok(hi) and hi < 1e5:
        lo, hi = hi, hi * 2
    while hi - lo > 1:
        mid = (lo + hi) // 2
        lo, hi = (mid, hi) if ok(mid) else (lo, mid)
    return lo
