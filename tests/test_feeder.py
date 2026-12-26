import json, os, shutil, subprocess, sys
import numpy as np
import pytest
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from feeder import LOAD, N, load_flow, max_evs, v_min
from evening import run


def test_published_base_case():
    v, loss = load_flow()
    assert loss == pytest.approx(202.68, abs=0.05)
    assert v_min()[0] == pytest.approx(0.9131, abs=1e-4) and v_min()[1] == 18
    assert LOAD.sum() == 3715 + 2300j


def test_max_evs_is_the_edge():
    for bus in (6, 18, 33):
        n = max_evs(bus)
        ev = np.zeros(N + 1)
        ev[bus] = n * 7.4
        assert v_min(1, ev)[0] >= 0.90
        ev[bus] = (n + 1) * 7.4
        assert v_min(1, ev)[0] < 0.90


def test_collapse_is_reported():
    ev = np.zeros(N + 1)
    ev[18] = 1e5
    assert load_flow(1, ev) == (None, None)


@pytest.mark.skipif(not shutil.which("node"), reason="node not installed")
def test_web_page_gives_the_same_numbers():
    js = """const F=require('./docs/feeder.js');const o={stations:[18,25,33],cars:60,points:25,kw:7.4,limit:.9,load:1,seed:7};
    const a=[false,true].map(rule=>{const r=F.run({...o,rule});return{vmin:r.vmin,done:r.done,below:r.below,hours:r.hours}});
    console.log(JSON.stringify({a,h:[6,12,18,25,33].map(b=>F.maxEvs(b,.9,1,7.4))}))"""
    w = json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT))
    assert w["h"] == [max_evs(b) for b in (6, 12, 18, 25, 33)]
    for r, rule in zip(w["a"], (False, True)):
        p = run([18, 25, 33], rule=rule)
        assert np.allclose(r["vmin"], p["vmin"], atol=1e-6)
        assert (r["done"], r["below"]) == (p["done"], p["below"])
        assert r["hours"] == pytest.approx(p["hours"])
