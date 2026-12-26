"""Draws the two figures in results/."""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from evening import run, STEPS
from feeder import max_evs

buses = list(range(3, 19)) + list(range(23, 34))
n = [max_evs(b) for b in buses]
fig, ax = plt.subplots(figsize=(8, 3.6), dpi=150)
ax.bar(range(len(buses)), n, color="#1d6fa5")
for x, v in enumerate(n):
    ax.text(x, v + 5, v, ha="center", fontsize=7.5)
ax.set_xticks(range(len(buses)), buses, fontsize=8)
ax.set(xlabel="Bus", ylabel="EVs (7.4 kW each)", title="Most EVs one bus can charge at the evening peak, limit 0.90 pu")
fig.tight_layout()
fig.savefig("results/ev_limit.png")

h = 12 + np.arange(STEPS) / 12
fig, ax = plt.subplots(figsize=(8, 3.6), dpi=150)
for rule, c, name in ((False, "#1c1f23", "no control"), (True, "#2f7d4f", "half-power rule")):
    ax.plot(h, run([18, 25, 33], rule=rule)["vmin"], color=c, label=name)
ax.axhline(0.9, color="#c0262d", ls="--", lw=1, label="limit")
ax.set_xlim(15, 30)
ax.set_xticks(range(15, 31, 3), ["3 pm", "6 pm", "9 pm", "midnight", "3 am", "6 am"])
ax.set(ylabel="Lowest voltage (pu)", title="180 cars at buses 18, 25 and 33")
ax.legend(frameon=False)
fig.tight_layout()
fig.savefig("results/evening.png")
