#!/usr/bin/env python3
"""
QUANTA :: a self-evolving quantum cellular-automata universe for the terminal
=============================================================================

  FIELD     Every cell holds a complex amplitude  psi = m * e^(i*phi), evolved by a
            discrete complex Ginzburg-Landau equation (the classic model of
            spiral waves, phase vortices and defect turbulence) whose Laplacian
            is "twisted" by a chiral phase weight on the neighbour ring, plus a
            Lenia-style growth law driven by neighbour interference.

  QUANTUM   decoherence (random Born-rule collapse: alive with prob m^2),
  EFFECTS   tunnelling (amplitude hops across the universe), entanglement
            (two regions locked as mirror/conjugate twins), global observation.

  EVOLVING  Each epoch the universe scores its own laws (entropy x activity x
  PHYSICS   density) and mutates them from the best rule found so far.
            Heat death or saturation triggers a new Big Bang.

  NEURAL    Agents with tiny evolving neural nets sense the field, move, eat
  LIFE      probability density, emit coherent waves, hunt other species,
            reproduce with mutation and speciate.

  SYNTH     A separate process turns the universe into generative ambient
            music: the rule sets the key and scale, the phase spectrum picks
            the chord, the population sets tempo and arpeggios, births ring
            plucks, cosmic events ring bells and sweeps. It streams to
            ffplay, or falls back to afplay chunks.

Pure Python standard library.  Run:  python3 quanta.py      (h = help)
"""
from __future__ import annotations

import argparse
import array
import cmath
import colorsys
import curses
import locale
import math
import multiprocessing as mp
import os
import queue as _queue
import random
import shutil
import signal
import subprocess
import sys
import tempfile
import time
import wave
import zlib
from collections import deque
from operator import mul

TAU = math.tau
SR = 22050

# ═══════════════════════════════ rule genome ══════════════════════════════════
GENES = {  # name: (lo, hi, mutation sigma)
    "r0":     (-0.1, 0.8, 0.06),    # linear gain: >0 amplifies the vacuum, <0 damps it
    "lam":    (0.0, 1.0, 0.08),     # coupling of the Lenia-style growth law
    "mu":     (0.5, 6.0, 0.30),     # centre of the growth window (effective neighbours)
    "sigma":  (0.3, 2.0, 0.12),     # width of the growth window
    "dt":     (0.05, 0.35, 0.03),   # integration rate
    "D":      (0.2, 3.0, 0.20),     # diffusion / coupling strength
    "alpha":  (-2.5, 2.5, 0.25),    # linear dispersion (Ginzburg-Landau alpha)
    "beta":   (-2.5, 2.5, 0.25),    # nonlinear frequency shift (Ginzburg-Landau beta)
    "twist":  (-math.pi, math.pi, 0.30),  # chiral phase twist of the neighbour ring
    "omega":  (-0.4, 0.4, 0.05),    # global phase rotation per step
    "kappa":  (0.0, 1.0, 0.10),     # how much interference (vs plain count) drives growth
    "gamma":  (0.0, 0.015, 0.002),  # decoherence rate (measurements per cell per step)
    "tunnel": (0.0, 0.002, 0.0003),  # tunnelling rate
}
GENE_LABEL = {"r0": "r gain", "lam": "λ growth", "mu": "μ centre", "sigma": "σ width",
              "dt": "Δt rate", "D": "D diffuse", "alpha": "α disp", "beta": "β nonlin",
              "twist": "τ twist", "omega": "ω spin", "kappa": "κ interf",
              "gamma": "γ decoh", "tunnel": "η tunnel"}

PRESETS = [  # hand-picked from rendered snapshots + the fitness landscape
    ("Defect Turbulence", dict(r0=0.15, lam=0.0, mu=2.5, sigma=0.7, dt=0.25, D=1.6, alpha=1.2, beta=-1.0,
                               twist=0.0, omega=0.03, kappa=0.5, gamma=0.001, tunnel=0.0002)),
    ("Spiral Vortices", dict(r0=0.3, lam=0.0, mu=2.5, sigma=0.7, dt=0.25, D=1.0, alpha=-0.4, beta=1.6,
                             twist=0.0, omega=0.08, kappa=0.5, gamma=0.004, tunnel=0.0003)),
    ("Chiral Waves", dict(r0=0.7, lam=0.0, mu=2.5, sigma=0.7, dt=0.25, D=1.2, alpha=0.6, beta=1.4,
                          twist=1.0, omega=0.05, kappa=0.5, gamma=0.002, tunnel=0.0003)),
    ("Growth Tides", dict(r0=0.2, lam=0.35, mu=3.5, sigma=1.2, dt=0.25, D=1.6, alpha=1.2, beta=-1.0,
                          twist=0.0, omega=0.03, kappa=0.5, gamma=0.001, tunnel=0.0002)),
    ("Quantum Foam", dict(r0=0.2, lam=0.2, mu=3.0, sigma=0.9, dt=0.2, D=0.8, alpha=1.5, beta=-1.2,
                          twist=-2.0, omega=0.15, kappa=0.8, gamma=0.008, tunnel=0.0015)),
]


class Rule:
    def __init__(self, genes=None):
        if genes is None:
            genes = {k: random.uniform(lo, hi) for k, (lo, hi, _) in GENES.items()}
        self.g = {k: min(GENES[k][1], max(GENES[k][0], float(genes[k]))) for k in GENES}
        h = zlib.crc32(repr([round(self.g[k], 4) for k in GENES]).encode()) & 0xFFFF
        self.name = f"Ψ-{h:04X}"

    def mutate(self, strength=1.0):
        g = dict(self.g)
        for k, (lo, hi, s) in GENES.items():
            if random.random() < 0.6:
                g[k] = g[k] + random.gauss(0.0, s * strength)
        return Rule(g)

    def norm(self, k):
        lo, hi, _ = GENES[k]
        return (self.g[k] - lo) / (hi - lo)


# ═══════════════════════════════ the field ════════════════════════════════════
class Universe:
    def __init__(self, w, h, rule):
        self.w, self.h = w, h
        self.psi = [[0j] * w for _ in range(h)]
        self.mag = [[0.0] * w for _ in range(h)]
        self.links = []          # entanglement: [ax, ay, bx, by, r, ttl]
        self.density = 0.0
        self.activity = 0.0
        self.steps = 0
        self.set_rule(rule)

    def set_rule(self, rule):
        self.rule = rule
        tw = rule.g["twist"]
        # neighbour order NW N NE W E SW S SE  -> compass index (E=0, counter-clockwise)
        ang = (3, 2, 1, 4, 0, 5, 6, 7)
        self.wdir = tuple(cmath.exp(1j * tw * a / 8.0) for a in ang)

    # ── editing helpers ──
    def put(self, x, y, z):
        x %= self.w
        y %= self.h
        m = abs(z)
        if m > 1.0:
            z /= m
            m = 1.0
        self.psi[y][x] = z
        self.mag[y][x] = m

    @staticmethod
    def disk(r):
        ry = max(1, r // 2)                       # terminal cells are ~2x taller than wide
        for dy in range(-ry, ry + 1):
            for dx in range(-r, r + 1):
                if (dx / r) ** 2 + (dy / ry) ** 2 <= 1.0:
                    yield dx, dy

    def seed_vortex(self, cx, cy, r=None, amp=1.0, charge=None):
        r = r or random.randint(3, 7)
        charge = random.choice((-2, -1, 1, 1, 2)) if charge is None else charge
        ph0 = random.uniform(0, TAU)
        for dx, dy in self.disk(r):
            ph = ph0 + charge * math.atan2(dy * 2.0, dx)
            self.put(cx + dx, cy + dy, cmath.rect(amp * random.uniform(0.5, 1.0), ph))

    def clear(self):
        for y in range(self.h):
            self.psi[y] = [0j] * self.w
            self.mag[y] = [0.0] * self.w
        self.links.clear()

    def big_bang(self):
        self.clear()
        for _ in range(max(6, self.w * self.h // 260)):
            self.seed_vortex(random.randrange(self.w), random.randrange(self.h))
        for _ in range(self.w * self.h // 18):   # quantum foam
            self.put(random.randrange(self.w), random.randrange(self.h),
                     cmath.rect(random.random() * 0.6, random.uniform(0, TAU)))

    def collapse_region(self, cx, cy, r):
        for dx, dy in self.disk(r):
            x, y = (cx + dx) % self.w, (cy + dy) % self.h
            m = self.mag[y][x]
            if m > 0.0:
                if random.random() < m * m:
                    self.psi[y][x] /= m
                    self.mag[y][x] = 1.0
                else:
                    self.psi[y][x] = 0j
                    self.mag[y][x] = 0.0

    def vacuum_bubble(self, cx, cy, r):
        for dx, dy in self.disk(r):
            self.put(cx + dx, cy + dy, 0j)

    def observe_all(self):
        rnd = random.random
        for y in range(self.h):
            prow, mrow = self.psi[y], self.mag[y]
            for x in range(self.w):
                m = mrow[x]
                if m > 0.0:
                    if rnd() < m * m:
                        prow[x] /= m
                        mrow[x] = 1.0
                    else:
                        prow[x] = 0j
                        mrow[x] = 0.0

    # ── dynamics ──
    def step(self):
        """Discrete complex Ginzburg-Landau dynamics with a chiral, interference-
        driven Lenia growth term:
            dpsi = r(x)·psi + D(1+i·alpha)·Lap_tau(psi) - (1+i·beta)|psi|^2·psi
            r(x) = r0 + lam·growth(p_eff),  p_eff = (1-kappa)·sum|psi_n| + kappa·|sum w_n psi_n|
        where Lap_tau uses neighbour weights w_n = exp(i·tau·angle_n): a twisted Laplacian."""
        g = self.rule.g
        w, h = self.w, self.h
        r0, lam, mu, dt, ka = g["r0"], g["lam"], g["mu"], g["dt"], g["kappa"]
        al = g["alpha"]
        D = min(g["D"], 1.2 / (dt * 1.5 * (1.0 + al * al)))      # explicit-Euler stability cap
        inv2s2 = 1.0 / (2.0 * g["sigma"] ** 2)
        cD = dt * D * complex(1.0, al) * 0.125
        cS = 1.0 + dt * (r0 - D)                                   # self term (I + dt(r0 - D))
        cB = dt * complex(1.0, g["beta"])
        dl = dt * lam
        rot = cmath.exp(1j * g["omega"])
        w0, w1, w2, w3, w4, w5, w6, w7 = self.wdir
        psi, mag = self.psi, self.mag
        exp, rnd = math.exp, random.random
        new_psi, new_mag = [], []
        act = tot = 0.0
        for y in range(h):
            N, C, S = psi[y - 1], psi[y], psi[(y + 1) % h]
            mN, mC, mS = mag[y - 1], mag[y], mag[(y + 1) % h]
            # torus shifts: R(r)[x] = r[x-1] (west value), L(r)[x] = r[x+1] (east value)
            p = [a + b + c + d + e + f + gg + hh for a, b, c, d, e, f, gg, hh in zip(
                mN[-1:] + mN[:-1], mN, mN[1:] + mN[:1], mC[-1:] + mC[:-1],
                mC[1:] + mC[:1], mS[-1:] + mS[:-1], mS, mS[1:] + mS[:1])]
            s = [w0 * a + w1 * b + w2 * c + w3 * d + w4 * e + w5 * f + w6 * gg + w7 * hh
                 for a, b, c, d, e, f, gg, hh in zip(
                     N[-1:] + N[:-1], N, N[1:] + N[:1], C[-1:] + C[:-1],
                     C[1:] + C[:1], S[-1:] + S[:-1], S, S[1:] + S[:1])]
            rp = [0j] * w
            rm = [0.0] * w
            for x in range(w):
                z = C[x]
                m = mC[x]
                sx = s[x]
                if lam:
                    px = p[x]
                    d = px - ka * (px - abs(sx)) - mu
                    gz = dl * (2.0 * exp(-d * d * inv2s2) - 1.0)
                else:
                    gz = 0.0
                zz = z * (cS + gz - cB * (m * m)) + cD * sx
                act += abs(zz - z)
                z = zz * rot
                m2 = abs(z)
                if m2 > 1.0:
                    z /= m2
                    m2 = 1.0
                elif m2 < 1e-4:
                    z = 0j
                    m2 = 0.0
                rp[x] = z
                rm[x] = m2
                tot += m2
            new_psi.append(rp)
            new_mag.append(rm)
        self.prev2, self.prev1 = getattr(self, "prev1", mag), mag
        self.psi, self.mag = psi, mag = new_psi, new_mag
        n = w * h
        self.density = tot / n
        self.activity = act / n

        # decoherence: Born-rule measurements of random cells
        for _ in range(int(g["gamma"] * n + rnd())):
            x, y = random.randrange(w), random.randrange(h)
            m = mag[y][x]
            if m > 0.0:
                if rnd() < m * m:
                    psi[y][x] /= m
                    mag[y][x] = 1.0
                else:
                    psi[y][x] = 0j
                    mag[y][x] = 0.0
        # tunnelling: amplitude hops to a random distant cell
        for _ in range(int(g["tunnel"] * n + rnd())):
            x1, y1 = random.randrange(w), random.randrange(h)
            x2, y2 = random.randrange(w), random.randrange(h)
            psi[y1][x1], psi[y2][x2] = psi[y2][x2], psi[y1][x1]
            mag[y1][x1], mag[y2][x2] = mag[y2][x2], mag[y1][x1]
        # entanglement: region B is the mirrored complex conjugate of region A
        for L in self.links:
            ax, ay, bx, by, r, _ = L
            for dx, dy in self.disk(r):
                xa, ya = (ax + dx) % w, (ay + dy) % h
                xb, yb = (bx - dx) % w, (by - dy) % h
                psi[yb][xb] = psi[ya][xa].conjugate()
                mag[yb][xb] = mag[ya][xa]
            L[5] -= 1
        if self.links:
            self.links = [L for L in self.links if L[5] > 0]
        self.steps += 1

    # ── measurements for evolution & music ──
    def spectrum(self, k=600):
        sx = sy = tot = 0.0
        hist = [0.0] * 8
        w, h, psi = self.w, self.h, self.psi
        for _ in range(k):
            z = psi[random.randrange(h)][random.randrange(w)]
            m = abs(z)
            if m < 0.03:
                continue
            sx += z.real
            sy += z.imag
            tot += m
            hist[int((math.atan2(z.imag, z.real) + math.pi) / TAU * 8) % 8] += m
        return (math.hypot(sx, sy) / tot if tot else 0.0), hist

    def structure(self, k=500):
        """entropy of |psi|, edge density, and an 'artifact' score in [0,1] that
        is low for degenerate period-2 stripes/checkerboards and flicker."""
        bins = [0] * 8
        pbins = [0.0] * 8
        t1 = t2 = 0.0
        w, h, mag, psi = self.w, self.h, self.mag, self.psi
        p1, p2 = getattr(self, "prev1", mag), getattr(self, "prev2", mag)
        ex1 = ex2 = ey1 = ey2 = 0.0
        for _ in range(k):
            x, y = random.randrange(w), random.randrange(h)
            m = mag[y][x]
            bins[min(7, int(m * 8))] += 1
            z = psi[y][x]
            pbins[int((math.atan2(z.imag, z.real) + math.pi) / TAU * 8) % 8] += m
            a, b = abs(m - mag[y][(x + 1) % w]), abs(m - mag[(y + 1) % h][x])
            ex1 += a
            ey1 += b
            ex2 += abs(m - mag[y][(x + 2) % w])
            ey2 += abs(m - mag[(y + 2) % h][x])
            t1 += abs(m - p1[y][x])
            t2 += abs(m - p2[y][x])
        e1 = ex1 + ey1
        H = -sum(c / k * math.log(c / k) for c in bins if c) / math.log(8)
        pt = sum(pbins) or 1.0
        Hp = -sum(c / pt * math.log(c / pt) for c in pbins if c) / math.log(8)
        H = 0.4 * H + 0.6 * Hp
        spatial = min(1.0, (ex2 + 1e-6) / (ex1 + 1e-6), (ey2 + 1e-6) / (ey1 + 1e-6))
        temporal = min(1.0, 1.4 * (t2 + 1e-6) / (t1 + 1e-6))
        return H, e1 / (2 * k), spatial * temporal


# ═══════════════════════════════ neural lifeforms ═════════════════════════════
NI, NH, NO = 12, 8, 5
EMAX = 3.0
GLYPHS = "ΨΦΩλξζθδσπβγεμηχ"
ADJ = [(-1, -1), (0, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (0, 1), (1, 1)]
NEAR = sorted([(dx, dy) for dx in range(-2, 3) for dy in range(-2, 3) if dx or dy],
              key=lambda d: d[0] * d[0] + d[1] * d[1])


class Species:
    __slots__ = ("id", "glyph", "color", "spin", "alive", "peak", "announced", "mutant", "maxgen")

    def __init__(self, sid, mutant):
        self.id = sid
        self.glyph = GLYPHS[sid % len(GLYPHS)]
        self.color = sid % 8
        self.spin = random.uniform(-0.15, 0.15)
        self.alive = self.peak = self.maxgen = 0
        self.announced = False
        self.mutant = mutant

    @property
    def name(self):
        return f"{self.glyph}{self.id}"


class Agent:
    __slots__ = ("x", "y", "e", "w1", "w2", "sp", "age", "gen", "dead", "ph", "maxage")


def random_brain():
    return ([[random.gauss(0, 0.9) for _ in range(NI)] for _ in range(NH)],
            [[random.gauss(0, 0.9) for _ in range(NH)] for _ in range(NO)])


def mutate_brain(w1, w2, rate=0.25, s=0.22):
    g = random.gauss
    r = random.random
    return ([[v + g(0, s) if r() < rate else v for v in row] for row in w1],
            [[v + g(0, s) if r() < rate else v for v in row] for row in w2])


class Life:
    def __init__(self, world, n=48):
        self.W = world
        self.cap = max(60, min(360, world.U.w * world.U.h // 18))
        self.agents = []
        self.species = {}
        self.next_sp = 0
        self.births = self.deaths = self.kills = 0
        U = world.U
        for _ in range(4):
            sp = self.new_species(False)
            brain = random_brain()
            cx, cy = random.randrange(U.w), random.randrange(U.h)
            for _ in range(n // 4):
                b = mutate_brain(*brain, rate=0.3, s=0.3)
                self.spawn((cx + random.randint(-6, 6)) % U.w, (cy + random.randint(-3, 3)) % U.h, sp, b)
        self.recount()

    def new_species(self, mutant):
        sp = Species(self.next_sp, mutant)
        self.species[sp.id] = sp
        self.next_sp += 1
        return sp.id

    def spawn(self, x, y, sp, brain=None, e=1.0, gen=0, ph=None):
        a = Agent()
        a.x, a.y, a.e, a.sp, a.age, a.gen, a.dead = x, y, e, sp, 0, gen, False
        a.w1, a.w2 = brain or random_brain()
        a.ph = random.uniform(0, TAU) if ph is None else ph
        a.maxage = random.randint(420, 760)
        self.agents.append(a)
        return a

    def colony(self, x, y, n=8):
        U = self.W.U
        sp = self.new_species(False)
        brain = random_brain()
        for _ in range(n):
            self.spawn((x + random.randint(-3, 3)) % U.w, (y + random.randint(-2, 2)) % U.h, sp,
                       mutate_brain(*brain, rate=0.3, s=0.3))
        return self.species[sp]

    def step(self):
        W = self.W
        U = W.U
        w, h = U.w, U.h
        psi, mag = U.psi, U.mag
        occ = {(a.x, a.y): a for a in self.agents}
        newborn = []
        tanh, sin, rnd = math.tanh, math.sin, random.random
        species = self.species
        for a in self.agents:
            if a.dead:
                continue
            x, y = a.x, a.y
            z = psi[y][x]
            m = mag[y][x]
            fx = fy = 0.0
            for dx, dy in NEAR:
                o = occ.get(((x + dx) % w, (y + dy) % h))
                if o is not None and o.sp != a.sp and not o.dead:
                    fx, fy = dx * 0.5, dy * 0.5
                    break
            inp = (mag[y - 1][x], mag[y][(x + 1) % w], mag[(y + 1) % h][x], mag[y][x - 1],
                   m, z.real, z.imag, a.e / EMAX - 0.5, fx, fy, sin(a.age * 0.15), 1.0)
            hid = [tanh(sum(map(mul, inp, row))) for row in a.w1]
            o0, o1, o2, o3, o4 = [tanh(sum(map(mul, hid, row))) for row in a.w2]
            cost = 0.014
            if o2 > 0.0 and m > 0.02:                       # eat probability density
                a.e += 0.32 * m * m
                psi[y][x] = z * 0.1
                mag[y][x] = m * 0.1
            if o3 > 0.25 and a.e > 0.6:                      # emit a coherent wave
                nz = psi[y][x] + cmath.rect(0.8, a.ph)
                nm = abs(nz)
                if nm > 1.0:
                    nz /= nm
                    nm = 1.0
                psi[y][x] = nz
                mag[y][x] = nm
                cost += 0.03
            a.ph += species[a.sp].spin
            dx = (o0 > 0.33) - (o0 < -0.33)
            dy = (o1 > 0.33) - (o1 < -0.33)
            if dx or dy:
                cost += 0.006
                nx, ny = (x + dx) % w, (y + dy) % h
                t = occ.get((nx, ny))
                if t is None or t.dead:
                    if occ.get((x, y)) is a:
                        del occ[(x, y)]
                    a.x, a.y = nx, ny
                    occ[(nx, ny)] = a
                elif t.sp != a.sp and a.e > t.e:             # predation
                    a.e += 0.7 * t.e
                    t.dead = True
                    t.e = 0.0
                    self.kills += 1
                    self.deaths += 1
                    if occ.get((x, y)) is a:
                        del occ[(x, y)]
                    a.x, a.y = nx, ny
                    occ[(nx, ny)] = a
                    if rnd() < 0.3:
                        W.cue_note(species[a.sp].id % 5, 0, 0.25, 2)
            a.e = min(EMAX, a.e - cost)
            a.age += 1
            if o4 > 0.0 and a.e > 1.8 and len(self.agents) + len(newborn) < self.cap:
                for ddx, ddy in random.sample(ADJ, 8):
                    cx, cy = (a.x + ddx) % w, (a.y + ddy) % h
                    if (cx, cy) not in occ:
                        sp = a.sp
                        if rnd() < 0.035:                     # speciation
                            sp = self.new_species(True)
                        brain = mutate_brain(a.w1, a.w2)
                        child = self.spawn(cx, cy, sp, brain, e=a.e * 0.45, gen=a.gen + 1, ph=a.ph)
                        self.agents.pop()                     # spawned list; keep in newborn
                        a.e *= 0.5
                        occ[(cx, cy)] = child
                        newborn.append(child)
                        self.births += 1
                        if rnd() < 0.35:
                            W.cue_note(species[a.sp].id % 7, 1 if a.y < h // 2 else 0, 0.22, 0)
                        break
            if a.e <= 0.0 or a.age > a.maxage:               # death -> decays into radiation
                a.dead = True
                self.deaths += 1
                if occ.get((a.x, a.y)) is a:
                    del occ[(a.x, a.y)]
                U.seed_vortex(a.x, a.y, r=2, amp=0.7)
        self.agents = [a for a in self.agents if not a.dead] + newborn
        random.shuffle(self.agents)
        self.recount()
        # abiogenesis: life re-emerges from bright regions if it dies out
        if len(self.agents) < 6 and rnd() < 0.03:
            best = max(((random.randrange(w), random.randrange(h)) for _ in range(40)),
                       key=lambda p: mag[p[1]][p[0]])
            sp = self.colony(best[0], best[1], 8)
            sp.alive = 8
            W.say(f"abiogenesis: life emerges ({sp.name})", 3)
            W.cue_note(0, 1, 0.4, 1)
            W.cue_note(4, 1, 0.35, 1)

    def recount(self):
        sps = self.species
        for sp in sps.values():
            sp.alive = 0
        for a in self.agents:
            sp = sps[a.sp]
            sp.alive += 1
            if a.gen > sp.maxgen:
                sp.maxgen = a.gen
        for sid in list(sps):
            sp = sps[sid]
            if sp.alive > sp.peak:
                sp.peak = sp.alive
            if sp.mutant and not sp.announced and sp.alive >= 6:
                sp.announced = True
                self.W.say(f"speciation: {sp.name} rises", 4)
                self.W.cue_note(sp.id % 7, 2, 0.35, 1)
            if sp.alive == 0:
                if sp.peak >= 10:
                    self.W.say(f"{sp.name} went extinct (peak {sp.peak})", 5)
                    self.W.cue_note(0, -1, 0.3, 2)
                del sps[sid]


# ═══════════════════════════════ evolution of physics ═════════════════════════
class Evolver:
    def __init__(self, world, epoch_len=360):
        self.W = world
        self.len = epoch_len
        self.epoch = 1
        self.champion = world.U.rule
        self.champ_fit = 0.0
        self.fit_hist = deque(maxlen=26)
        self.last_fit = 0.0
        self.reset()

    def reset(self):
        self.t = 0
        self.sum_d = self.sum_a = self.sum_H = self.sum_E = self.sum_Q = 0.0
        self.nH = 0
        self.low = self.high = self.still = 0

    def fitness(self):
        t = max(1, self.t)
        d, a = self.sum_d / t, self.sum_a / t
        H = self.sum_H / max(1, self.nH)
        E = self.sum_E / max(1, self.nH)
        Q = self.sum_Q / max(1, self.nH)
        dens = math.exp(-((d - 0.45) / 0.3) ** 2)
        act = math.exp(-((math.log(a + 1e-6) - math.log(0.12)) / 1.5) ** 2)
        return H * dens * act * (0.5 + min(1.0, E * 3)) * Q ** 2

    def observe(self):
        U = self.W.U
        d, a = U.density, U.activity
        self.t += 1
        self.sum_d += d
        self.sum_a += a
        if self.t % 10 == 0:
            H, E, Q = U.structure()
            self.sum_H += H
            self.sum_E += E
            self.sum_Q += Q
            self.nH += 1
        self.low = self.low + 1 if d < 0.004 else 0
        self.high = self.high + 1 if d > 0.85 else 0
        self.still = self.still + 1 if a < 0.0004 else 0
        if self.low > 40:
            self.end("heat death")
        elif self.high > 60:
            self.end("saturation")
        elif self.still > 120:
            self.end("frozen")
        elif self.t >= self.len:
            self.end(None)

    def end(self, reason):
        W = self.W
        U = W.U
        fit = 0.0 if reason in ("heat death", "saturation") else self.fitness()
        self.last_fit = fit
        self.fit_hist.append(fit)
        self.champ_fit *= 0.97                       # old records slowly fade
        old = U.rule
        if fit >= self.champ_fit and fit > 0:
            self.champion, self.champ_fit = old, fit
            W.say(f"★ {old.name} crowned champion (fit {fit:.3f})", 3)
        new = self.champion.mutate(1.0 if fit > 0 else 1.7)
        U.set_rule(new)
        self.epoch += 1
        if reason in ("heat death", "saturation"):
            W.say(f"{reason.upper()}: universe resets — Big Bang", 5)
            U.big_bang()
            W.sweep = True
        elif reason == "frozen":
            W.say("universe froze — vacuum fluctuations injected", 5)
            for _ in range(6):
                U.seed_vortex(random.randrange(U.w), random.randrange(U.h))
        elif reason == "forced":
            W.say(f"laws rewritten by hand -> {new.name}", 4)
        else:
            W.say(f"epoch {self.epoch}: physics mutates -> {new.name}", 2)
        W.cue_note(0, 0, 0.35, 1)
        W.cue_note(2, 0, 0.3, 1)
        W.cue_note(4, 1, 0.3, 1)
        self.reset()


# ═══════════════════════════════ world + autonomous director ══════════════════
class World:
    def __init__(self, w, h, rule):
        self.U = Universe(w, h, rule)
        self.U.big_bang()
        self.log = deque(maxlen=9)
        self.cues = []
        self.sweep = False
        self.auto = True
        self.next_event = 140
        self.life = Life(self)
        self.evo = Evolver(self)
        self.hist = {k: deque(maxlen=26) for k in ("density", "activity", "life", "species")}
        self.say(f"BIG BANG — laws {rule.name}", 2)

    def say(self, msg, color=1):
        self.log.appendleft((self.U.steps, msg, color))

    def cue_note(self, deg, octave, vel, timbre):
        if len(self.cues) < 32:
            self.cues.append((deg, octave, vel, timbre))

    def step(self):
        U = self.U
        U.step()
        self.life.step()
        self.evo.observe()
        if self.auto and U.steps >= self.next_event:
            self.director()
        if U.steps % 6 == 0:
            self.hist["density"].append(U.density)
            self.hist["activity"].append(U.activity)
            self.hist["life"].append(len(self.life.agents))
            self.hist["species"].append(len(self.life.species))

    def director(self):
        self.next_event = self.U.steps + random.randint(100, 280)
        ev = random.choices(
            [self.ev_fluct, self.ev_entangle, self.ev_measure, self.ev_vacuum,
             self.ev_panspermia, self.ev_drift],
            weights=[5, 2, 2, 1, 1, 2])[0]
        ev()

    def rand_xy(self):
        return random.randrange(self.U.w), random.randrange(self.U.h)

    # ── events (shared by the director and the keyboard/mouse) ──
    def ev_fluct(self, x=None, y=None, user=False):
        if x is None:
            x, y = self.rand_xy()
        self.U.seed_vortex(x, y)
        self.say(f"{'you seed' if user else 'quantum fluctuation:'} vortex @{x},{y}", 4 if user else 1)
        self.cue_note(random.randrange(7), 1, 0.35, 1)

    def ev_entangle(self):
        U = self.U
        ax, ay = self.rand_xy()
        bx, by = U.w - 1 - ax, U.h - 1 - ay
        r = random.randint(4, 7)
        U.seed_vortex(ax, ay, r=r)
        U.links.append([ax, ay, bx, by, r, 260])
        self.say(f"entanglement @{ax},{ay} ⇄ @{bx},{by}", 6)
        self.cue_note(0, 1, 0.35, 1)
        self.cue_note(4, 1, 0.35, 1)

    def ev_measure(self):
        x, y = self.rand_xy()
        self.U.collapse_region(x, y, random.randint(6, 11))
        self.say(f"an observer measures region @{x},{y}", 2)
        self.cue_note(0, -1, 0.4, 2)

    def ev_observe_all(self):
        self.U.observe_all()
        self.say("GLOBAL OBSERVATION — wavefunction collapses", 5)
        self.sweep = True

    def ev_vacuum(self):
        x, y = self.rand_xy()
        self.U.vacuum_bubble(x, y, random.randint(6, 12))
        self.say(f"false-vacuum bubble erupts @{x},{y}", 5)
        self.sweep = True

    def ev_panspermia(self, x=None, y=None):
        if x is None:
            x, y = self.rand_xy()
        sp = self.life.colony(x, y, 8)
        self.say(f"panspermia: {sp.name} lands @{x},{y}", 3)
        self.cue_note(sp.id % 7, 2, 0.4, 1)

    def ev_drift(self):
        U = self.U
        old = U.rule
        new = old.mutate(0.35)
        k = max(GENES, key=lambda k: abs(new.norm(k) - old.norm(k)))
        U.set_rule(new)
        d = new.g[k] - old.g[k]
        self.say(f"constants drift: {GENE_LABEL[k].split()[0]} {d:+.3g}", 6)
        self.cue_note(random.randrange(7), 1, 0.25, 1)

    def ev_bigbang(self):
        self.U.big_bang()
        self.say("BIG BANG — the universe is reborn", 5)
        self.sweep = True


# ═══════════════════════════════ music: composition ═══════════════════════════
SCALES = [("minor pentatonic", [0, 3, 5, 7, 10]), ("phrygian", [0, 1, 3, 5, 7, 8, 10]),
          ("hirajoshi", [0, 2, 3, 7, 8]), ("dorian", [0, 2, 3, 5, 7, 9, 10]),
          ("major pentatonic", [0, 2, 4, 7, 9]), ("lydian", [0, 2, 4, 6, 7, 9, 11]),
          ("whole tone", [0, 2, 4, 6, 8, 10])]
NOTE_NAMES = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split()


def note_name(m):
    return f"{NOTE_NAMES[m % 12]}{m // 12 - 1}"


def mtof(m):
    return 440.0 * 2.0 ** ((m - 69) / 12.0)


def compose(world):
    """Translate the universe's current state into a score for the synth."""
    U = world.U
    g = U.rule.g
    si = int((g["twist"] + math.pi) / TAU * len(SCALES)) % len(SCALES)
    sname, scale = SCALES[si]
    L = len(scale)
    root = 45 + (int((g["mu"] - 1.0) / 2.8 * 11.99) * 7) % 12     # circle of fifths
    if root > 50:
        root -= 12
    R, hist = U.spectrum()
    order = sorted(range(8), key=lambda i: -hist[i])[:4]
    chord = sorted({root + 12 + scale[i % L] + 12 * (i // L) for i in order})
    if len(chord) < 3:
        chord = sorted({root + 12, root + 12 + scale[2 % L], root + 24})
    n_life = len(world.life.agents)
    cues = [(root + 12 * (2 + o) + scale[d % L] + 12 * (d // L), v, t) for d, o, v, t in world.cues]
    world.cues = []
    score = dict(root=root, scale=scale, scale_name=sname, chord=chord,
                 pad=min(1.0, 0.25 + U.density * 2.5), bass=0.3 + 0.7 * R,
                 bright=min(1.0, U.activity * 14), noise=min(1.0, g["gamma"] / 0.015 * 0.6 + U.activity * 4),
                 bpm=int(66 + min(54, n_life / 4)), arp=min(0.85, 0.08 + n_life / 260),
                 cues=cues, sweep=world.sweep)
    world.sweep = False
    return score


# ═══════════════════════════════ music: synthesis ═════════════════════════════
class Synth:
    """Stateful block synth: 4 gliding pad voices, sub bass, FM plucks/bells,
    breathing noise, a downward sweep for cataclysms, cross-fed echo, soft clip."""

    def __init__(self, sr=SR):
        self.sr = sr
        self.voices = [[110.0, 110.0, 0.0, 0.0, random.random() * TAU, random.random() * TAU]
                       for _ in range(4)]      # f, f_target, amp, amp_target, phA, phB
        self.bass = [55.0, 55.0, 0.0, 0.0, 0.0]
        self.plucks = []
        self.pending = deque(maxlen=16)
        self.d1 = [0.0] * int(0.331 * sr)
        self.d2 = [0.0] * int(0.493 * sr)
        self.i1 = self.i2 = 0
        self.lp = 0.0
        self.lfo = 0.0
        self.noise = 0.0
        self.bright = 0.0
        self.sweep = None
        self.t = 0
        self.next_tick = 0.0
        self.tick_n = 0
        self.bpm, self.arp, self.root, self.scale, self.deg = 80, 0.2, 45, [0, 3, 5, 7, 10], 0

    def apply(self, s):
        self.root, self.scale = s["root"], s["scale"]
        for i, v in enumerate(self.voices):
            if i < len(s["chord"]):
                v[1] = mtof(s["chord"][i])
                v[3] = 0.065 * s["pad"]
            else:
                v[3] = 0.0
        self.bass[1] = mtof(self.root - 12)
        self.bass[3] = 0.20 * s["bass"]
        self.bright, self.noise, self.bpm, self.arp = s["bright"], s["noise"], s["bpm"], s["arp"]
        self.pending.extend(s["cues"])
        if s.get("sweep"):
            self.sweep = [1500.0, 0.0, 0.22]

    def trigger(self, midi, vel, timbre, start):
        f = mtof(midi)
        ratio, idx, dec = ((2.0, 1.2, 0.7), (3.5, 2.6, 1.8), (1.0, 0.7, 0.35))[timbre]
        sr = self.sr
        self.plucks.append([0.0, TAU * f / sr, vel, math.exp(-1.0 / (dec * sr)),
                            0.0, TAU * f * ratio / sr, idx / vel, start])
        if len(self.plucks) > 14:
            del self.plucks[0]

    def render(self, n):
        sr = self.sr
        sin = math.sin
        dry = [0.0] * n
        send = [0.0] * n
        # sequencer (16th-note grid)
        tick_len = sr * 60.0 / self.bpm / 4.0
        while self.next_tick < self.t + n:
            off = max(0, int(self.next_tick - self.t))
            if self.pending:
                m, v, tb = self.pending.popleft()
                self.trigger(m, v, tb, off)
            if self.tick_n % 2 == 0 and random.random() < self.arp:
                L = len(self.scale)
                self.deg = max(0, min(2 * L - 1, self.deg + random.choice((-2, -1, 1, 1, 2))))
                m = self.root + 24 + self.scale[self.deg % L] + 12 * (self.deg // L)
                self.trigger(m, random.uniform(0.08, 0.16), 0, off)
            self.next_tick += tick_len
            self.tick_n += 1
        # pads: per-block exponential glide, linearly interpolated per sample
        kf = 1.0 - math.exp(-n / (sr * 0.6))
        ka = 1.0 - math.exp(-n / (sr * 1.0))
        br = 0.35 * self.bright
        for v in self.voices:
            f0, a0 = v[0], v[2]
            f1 = f0 + (v[1] - f0) * kf
            a1 = a0 + (v[3] - a0) * ka
            if a0 < 1e-5 and a1 < 1e-5:
                v[0], v[2] = v[1], a1
                continue
            inc = TAU * f0 / sr
            dinc = (TAU * f1 / sr - inc) / n
            amp, damp = a0, (a1 - a0) / n
            pa, pb = v[4], v[5]
            for i in range(n):
                s = amp * (sin(pa) + sin(pb) + br * sin(2.0 * pa))
                dry[i] += s
                send[i] += 0.25 * s
                pa += inc
                pb += inc * 1.0035
                inc += dinc
                amp += damp
            v[0], v[2], v[4], v[5] = f1, a1, pa % TAU, pb % TAU
        # sub bass with slow breathing
        b = self.bass
        b[0] += (b[1] - b[0]) * kf
        b[2] += (b[3] - b[2]) * ka
        inc = TAU * b[0] / sr
        ph, amp, lfo = b[4], b[2], self.lfo
        for i in range(n):
            dry[i] += amp * (0.75 + 0.25 * sin(lfo)) * (sin(ph) + 0.3 * sin(2.0 * ph))
            ph += inc
            lfo += 0.00003
        b[4] = ph % TAU
        # breathing filtered noise ("decoherence hiss")
        na = 0.05 * self.noise
        if na > 1e-4:
            rnd = random.random
            lp = self.lp
            for i in range(n):
                wn = rnd() * 2.0 - 1.0
                lp += 0.08 * (wn - lp)
                send[i] += na * (wn - lp) * (0.5 + 0.5 * sin(lfo * 3.0 + i * 0.00002))
            self.lp = lp
        self.lfo = lfo % TAU
        # FM plucks / bells
        alive = []
        for p in self.plucks:
            ph, inc, amp, dec, mph, minc, idx, st = p
            for i in range(st, n):
                s = amp * sin(ph + idx * amp * sin(mph))
                send[i] += s
                dry[i] += 0.6 * s
                ph += inc
                mph += minc
                amp *= dec
            if amp > 2e-4:
                alive.append([ph % TAU, inc, amp, dec, mph % TAU, minc, idx, 0])
        self.plucks = alive
        # cataclysm sweep
        if self.sweep:
            f, ph, amp = self.sweep
            for i in range(n):
                s = amp * sin(ph)
                send[i] += s
                dry[i] += 0.5 * s
                ph += TAU * f / sr
                f *= 0.99990
                amp *= 0.99994
            self.sweep = [f, ph % TAU, amp] if amp > 2e-4 else None
        # cross-fed echo network + soft clip
        d1, d2 = self.d1, self.d2
        L1, L2 = len(d1), len(d2)
        i1, i2 = self.i1, self.i2
        tanh = math.tanh
        out = [0.0] * n
        for i in range(n):
            x = send[i]
            a = d1[i1]
            c = d2[i2]
            d1[i1] = x + 0.42 * c
            d2[i2] = 0.6 * x + 0.38 * a
            out[i] = tanh(1.3 * (dry[i] + 0.5 * a + 0.4 * c)) * 0.85
            i1 += 1
            if i1 == L1:
                i1 = 0
            i2 += 1
            if i2 == L2:
                i2 = 0
        self.i1, self.i2 = i1, i2
        self.t += n
        return out


def pcm16(buf, vol):
    k = 32000.0 * vol
    return array.array("h", [int(v * k) for v in buf]).tobytes()


def player_mode():
    if shutil.which("ffplay"):
        return "ffplay"
    if shutil.which("afplay"):
        return "afplay"
    return None


def synth_process(q, mode, volume):
    """Runs in its own process (no GIL contention with the simulation)."""
    signal.signal(signal.SIGINT, signal.SIG_IGN)
    syn = Synth()
    muted = False
    procs = []
    player = None
    tmpdir = tempfile.mkdtemp(prefix="quanta_")
    block = SR // 4 if mode == "ffplay" else SR
    if mode == "ffplay":
        player = subprocess.Popen(
            ["ffplay", "-nodisp", "-autoexit", "-loglevel", "quiet", "-fflags", "nobuffer",
             "-flags", "low_delay", "-probesize", "32", "-analyzeduration", "0",
             "-f", "s16le", "-ar", str(SR), "-ch_layout", "mono", "-i", "-"],
            stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    t0 = time.monotonic()
    written = 0.0
    lead = 0.30 if mode == "ffplay" else 0.6
    n_chunk = 0
    try:
        while True:
            while True:
                try:
                    msg = q.get_nowait()
                except _queue.Empty:
                    break
                if msg is None:
                    return
                if "mute" in msg:
                    muted = msg["mute"]
                else:
                    syn.apply(msg)
            ahead = written - (time.monotonic() - t0)
            if ahead > lead:
                time.sleep(min(0.05, ahead - lead))
                continue
            if ahead < -0.3:                       # underrun: resync the clock
                t0 = time.monotonic() - written
            buf = syn.render(block)
            data = pcm16(buf, 0.0 if muted else volume)
            if mode == "ffplay":
                if player.poll() is not None:
                    return
                player.stdin.write(data)
                player.stdin.flush()
            else:                                  # afplay: one wav per second
                k = 64
                for i in range(k):                 # tiny fades hide chunk seams
                    buf[i] *= i / k
                    buf[-1 - i] *= i / k
                path = os.path.join(tmpdir, f"c{n_chunk % 6}.wav")
                with wave.open(path, "wb") as wf:
                    wf.setnchannels(1)
                    wf.setsampwidth(2)
                    wf.setframerate(SR)
                    wf.writeframes(pcm16(buf, 0.0 if muted else volume))
                procs = [p for p in procs if p.poll() is None]
                wait = written - (time.monotonic() - t0) - 0.02
                if wait > 0:
                    time.sleep(wait)
                procs.append(subprocess.Popen(["afplay", path], stdout=subprocess.DEVNULL,
                                              stderr=subprocess.DEVNULL))
            written += block / SR
            n_chunk += 1
    except (BrokenPipeError, OSError):
        pass
    finally:
        if player:
            try:
                player.stdin.close()
            except OSError:
                pass
            player.terminate()
        for p in procs:
            p.terminate()
        shutil.rmtree(tmpdir, ignore_errors=True)


class AudioLink:
    def __init__(self, enabled, volume):
        self.mode = player_mode() if enabled else None
        self.muted = False
        self.proc = None
        if self.mode:
            ctx = mp.get_context("spawn")
            self.q = ctx.Queue(maxsize=32)
            self.proc = ctx.Process(target=synth_process, args=(self.q, self.mode, volume), daemon=True)
            self.proc.start()

    @property
    def status(self):
        if not self.proc:
            return "off"
        if not self.proc.is_alive():
            return "died"
        return "muted" if self.muted else f"▶ {self.mode}"

    def send(self, msg):
        if self.proc:
            try:
                self.q.put_nowait(msg)
            except _queue.Full:
                pass

    def toggle_mute(self):
        self.muted = not self.muted
        self.send({"mute": self.muted})

    def close(self):
        if self.proc:
            try:
                self.q.put(None, timeout=0.5)
            except Exception:
                pass
            self.proc.join(1.5)
            if self.proc.is_alive():
                self.proc.terminate()


# ═══════════════════════════════ terminal UI ══════════════════════════════════
RAMP = " .:-=+*#%@"
ARROWS = "←↙↓↘→↗↑↖"
BLOCKS = "·░▒▓█"
SPARK = "▁▂▃▄▅▆▇█"
VIEWS = ["ψ amplitude·phase", "φ phase flow", "|ψ|² probability"]


def spark(vals, width):
    vals = list(vals)[-width:]
    if not vals:
        return ""
    lo, hi = min(vals), max(vals)
    rng = (hi - lo) or 1.0
    return "".join(SPARK[min(7, int((v - lo) / rng * 7.99))] for v in vals)


class Palette:
    def __init__(self):
        curses.start_color()
        try:
            curses.use_default_colors()
            bg = -1
        except curses.error:
            bg = curses.COLOR_BLACK
        rich = curses.COLORS >= 256 and curses.COLOR_PAIRS >= 64
        C = curses

        def cube(r, g, b):
            return 16 + 36 * round(r * 5) + 6 * round(g * 5) + round(b * 5)

        basic = [C.COLOR_RED, C.COLOR_RED, C.COLOR_YELLOW, C.COLOR_YELLOW, C.COLOR_GREEN,
                 C.COLOR_GREEN, C.COLOR_CYAN, C.COLOR_CYAN, C.COLOR_BLUE, C.COLOR_BLUE,
                 C.COLOR_MAGENTA, C.COLOR_MAGENTA]
        self.hi, self.lo = [], []
        for i in range(12):
            if rich:
                hi = cube(*colorsys.hsv_to_rgb(i / 12, 0.70, 1.0))
                lo = cube(*colorsys.hsv_to_rgb(i / 12, 0.85, 0.55))
            else:
                hi = lo = basic[i]
            C.init_pair(1 + i, hi, bg)
            C.init_pair(13 + i, lo, bg)
            self.hi.append(C.color_pair(1 + i) | (0 if rich else C.A_BOLD))
            self.lo.append(C.color_pair(13 + i) | (0 if rich else C.A_DIM))
        afg = [231, 226, 201, 51, 46, 208, 196, 141] if rich else \
            [C.COLOR_WHITE, C.COLOR_YELLOW, C.COLOR_MAGENTA, C.COLOR_CYAN, C.COLOR_GREEN,
             C.COLOR_RED, C.COLOR_RED, C.COLOR_BLUE]
        abg = 236 if rich else C.COLOR_BLACK
        self.agent = []
        for i in range(8):
            C.init_pair(30 + i, afg[i], abg)
            self.agent.append(C.color_pair(30 + i) | C.A_BOLD)
        ui = [(213, C.COLOR_MAGENTA), (250, C.COLOR_WHITE), (220, C.COLOR_YELLOW),
              (120, C.COLOR_GREEN), (87, C.COLOR_CYAN), (203, C.COLOR_RED), (177, C.COLOR_MAGENTA),
              (240, C.COLOR_BLUE)]
        self.ui = []
        for i, (r, b) in enumerate(ui):
            C.init_pair(40 + i, r if rich else b, bg)
            self.ui.append(C.color_pair(40 + i))
        # ui: 0 title, 1 text, 2 accent, 3 good, 4 cyan, 5 alert, 6 violet, 7 frame


class App:
    PW = 36

    def __init__(self, scr, args):
        self.scr = scr
        self.args = args
        curses.curs_set(0)
        scr.nodelay(True)
        scr.keypad(True)
        curses.mousemask(curses.ALL_MOUSE_EVENTS | curses.REPORT_MOUSE_POSITION)
        curses.mouseinterval(0)
        self.P = Palette()
        rows, cols = scr.getmaxyx()
        self.panel = cols >= 84
        w = min(200, cols - (self.PW + 1 if self.panel else 0))
        h = min(64, rows - 1)
        name, genes = PRESETS[(args.preset - 1) % len(PRESETS)]
        self.world = World(max(20, w), max(10, h), Rule(genes))
        self.world.say(f"preset: {name}", 4)
        self.view = 0
        self.paused = False
        self.speed = 1
        self.help = False
        self.fps = 0.0
        self.score = None
        self.audio = AudioLink(not args.mute, args.volume)

    # ── main loop ──
    def run(self):
        t_start = t_fps = time.monotonic()
        frames = 0
        last_send = 0.0
        try:
            while True:
                t0 = time.monotonic()
                if not self.handle_input():
                    break
                if not self.paused:
                    for _ in range(self.speed):
                        self.world.step()
                if t0 - last_send > 0.5:
                    self.score = compose(self.world)
                    if self.paused:
                        self.score["arp"] = 0.0
                    self.audio.send(self.score)
                    last_send = t0
                self.draw()
                frames += 1
                if t0 - t_fps >= 1.0:
                    self.fps = frames / (t0 - t_fps)
                    frames = 0
                    t_fps = t0
                if self.args.duration and t0 - t_start > self.args.duration:
                    break
                dt = time.monotonic() - t0
                if dt < 1 / 30:
                    time.sleep(1 / 30 - dt)
        except KeyboardInterrupt:
            pass
        finally:
            self.audio.close()

    def handle_input(self):
        W = self.world
        U = W.U
        while True:
            k = self.scr.getch()
            if k == -1:
                return True
            if k in (ord("q"), ord("Q")):
                return False
            if self.help and k != curses.KEY_MOUSE:
                self.help = False
                continue
            c = chr(k) if 0 <= k < 256 else ""
            if c == " ":
                self.paused = not self.paused
                W.say("paused" if self.paused else "resumed", 1)
            elif c == "." and self.paused:
                W.step()
            elif c == "h" or c == "?":
                self.help = True
            elif c == "v":
                self.view = (self.view + 1) % len(VIEWS)
            elif c == "m":
                self.audio.toggle_mute()
            elif c == "a":
                W.auto = not W.auto
                W.say(f"autonomous director {'ON' if W.auto else 'OFF'}", 4)
            elif c == "r":
                W.evo.end("forced")
            elif c == "R":
                U.set_rule(Rule())
                W.say(f"random laws of physics -> {U.rule.name}", 5)
            elif c == "n":
                W.ev_bigbang()
            elif c == "o":
                W.ev_observe_all()
            elif c == "e":
                W.ev_entangle()
            elif c == "f":
                W.ev_fluct(user=True)
            elif c == "x":
                W.ev_vacuum()
            elif c == "l":
                W.ev_panspermia()
            elif c in "+=":
                self.speed = min(8, self.speed + 1)
            elif c in "-_":
                self.speed = max(1, self.speed - 1)
            elif c and c in "12345":
                name, genes = PRESETS[int(c) - 1]
                U.set_rule(Rule(genes))
                W.evo.reset()
                W.say(f"preset {c}: {name}", 4)
            elif k == curses.KEY_MOUSE:
                try:
                    _, mx, my, _, b = curses.getmouse()
                except curses.error:
                    continue
                if mx < U.w and my < U.h:
                    if b & (curses.BUTTON1_PRESSED | curses.BUTTON1_CLICKED):
                        W.ev_fluct(mx, my, user=True)
                    elif b & (curses.BUTTON3_PRESSED | curses.BUTTON3_CLICKED):
                        W.ev_panspermia(mx, my)
            elif k == curses.KEY_RESIZE:
                self.scr.erase()

    # ── drawing ──
    def put(self, y, x, s, attr=0, maxw=None):
        rows, cols = self.scr.getmaxyx()
        if y >= rows or x >= cols:
            return
        n = cols - x - (1 if y == rows - 1 else 0)
        if maxw is not None:
            n = min(n, maxw)
        if n <= 0:
            return
        try:
            self.scr.addnstr(y, x, s, n, attr)
        except curses.error:
            pass

    def draw(self):
        self.scr.erase()
        self.draw_field()
        if self.panel:
            self.draw_panel()
        self.draw_status()
        if self.help:
            self.draw_help()
        self.scr.refresh()

    def draw_field(self):
        U = self.world.U
        hi, lo = self.P.hi, self.P.lo
        atan2, pi = math.atan2, math.pi
        k12 = 12 / TAU
        view = self.view
        put = self.put
        for y in range(U.h):
            prow, mrow = U.psi[y], U.mag[y]
            buf = []
            cur = None
            x0 = 0
            for x in range(U.w):
                m = mrow[x]
                if m < 0.05:
                    buf.append(" ")
                    continue
                z = prow[x]
                hidx = int((atan2(z.imag, z.real) + pi) * k12) % 12
                if view == 0:
                    ch = RAMP[int(m * 9.99)]
                    attr = hi[hidx] if m > 0.5 else lo[hidx]
                elif view == 1:
                    ch = ARROWS[(hidx * 2 + 1) // 3 % 8]
                    attr = hi[hidx] if m > 0.3 else lo[hidx]
                else:
                    p = m * m
                    ch = BLOCKS[int(p * 4.99)]
                    attr = hi[hidx] if p > 0.25 else lo[hidx]
                if attr != cur:
                    if buf:
                        put(y, x0, "".join(buf), cur or 0)
                    x0 = x
                    buf = []
                    cur = attr
                buf.append(ch)
            if buf:
                put(y, x0, "".join(buf), cur or 0)
        acc = self.P.ui[2] | curses.A_BOLD
        for ax, ay, bx, by, r, ttl in U.links:
            put(ay, ax, "⊗", acc)
            put(by, bx, "⊗", acc)
        sps = self.world.life.species
        ag = self.P.agent
        for a in self.world.life.agents:
            sp = sps.get(a.sp)
            if sp:
                put(a.y, a.x, sp.glyph, ag[sp.color] | (0 if a.e > 0.6 else curses.A_DIM))

    def draw_panel(self):
        W = self.world
        U = W.U
        ui = self.P.ui
        x = U.w + 1
        pw = self.PW - 1
        rows, _ = self.scr.getmaxyx()
        for y in range(rows - 1):
            self.put(y, U.w, "│", ui[7])
        y = 0
        self.put(y, x, " Ψ  Q U A N T A ", ui[0] | curses.A_BOLD | curses.A_REVERSE)
        self.put(y, x + 17, "self-evolving", ui[6])
        y += 1
        st = "PAUSED" if self.paused else f"{self.fps:4.1f}fps ×{self.speed}"
        self.put(y, x, f"epoch {W.evo.epoch:<3} step {U.steps:<7,} {st}", ui[1], pw)
        y += 1
        champ = "★" if U.rule is W.evo.champion else " "
        self.put(y, x, f"laws {U.rule.name}{champ}", ui[2] | curses.A_BOLD)
        self.put(y, x + 13, f"fit {W.evo.last_fit:.3f} best {W.evo.champ_fit:.3f}", ui[1], pw - 13)
        y += 1
        prog = int(W.evo.t / W.evo.len * (pw - 1))
        self.put(y, x, "▰" * prog + "▱" * (pw - 1 - prog), ui[7])
        y += 1
        for kname in GENES:
            f = U.rule.norm(kname)
            n8 = int(f * 80)
            bar = "█" * (n8 // 8) + (" ▏▎▍▌▋▊▉"[n8 % 8] if n8 < 80 else "")
            self.put(y, x, f"{GENE_LABEL[kname]:<9}", ui[1])
            self.put(y, x + 9, f"{bar:<10}", ui[4])
            v = U.rule.g[kname]
            self.put(y, x + 20, f"{v:>8.4f}" if abs(v) < 0.1 else f"{v:>8.3f}", ui[1])
            y += 1
        self.put(y, x, "─" * pw, ui[7])
        y += 1
        sw = 16
        for label, key, val, col in (
                ("density ", "density", f"{U.density:.3f}", 4),
                ("activity", "activity", f"{U.activity:.4f}", 6),
                ("lifeform", "life", f"{len(W.life.agents)}", 3),
                ("species ", "species", f"{len(W.life.species)}", 2)):
            self.put(y, x, label, ui[1])
            self.put(y, x + 9, spark(W.hist[key], sw), ui[col])
            self.put(y, x + 10 + sw, val, ui[1] | curses.A_BOLD)
            y += 1
        self.put(y, x, "fitness ", ui[1])
        self.put(y, x + 9, spark(W.evo.fit_hist, sw), ui[0])
        y += 1
        self.put(y, x, "─" * pw, ui[7])
        y += 1
        top = sorted(W.life.species.values(), key=lambda s: -s.alive)[:5]
        for sp in top:
            if y >= rows - 12:
                break
            self.put(y, x, f" {sp.glyph} ", self.P.agent[sp.color])
            self.put(y, x + 4, f"{sp.name:<5}", ui[1])
            bar = "■" * min(12, max(1, sp.alive // 6))
            self.put(y, x + 10, f"{bar:<12}", self.P.agent[sp.color] & ~curses.A_BOLD)
            self.put(y, x + 23, f"{sp.alive:>3} g{sp.maxgen}", ui[1], pw - 23)
            y += 1
        self.put(y, x, "─" * pw, ui[7])
        y += 1
        sc = self.score
        if sc:
            self.put(y, x, "♫ ", ui[0] | curses.A_BOLD)
            self.put(y, x + 2, f"{NOTE_NAMES[sc['root'] % 12]} {sc['scale_name']}", ui[2])
            self.put(y, x + 26, f"{sc['bpm']}bpm", ui[1])
            y += 1
            self.put(y, x + 2, " ".join(note_name(m) for m in sc["chord"]), ui[4])
            self.put(y, x + 20, f"{self.audio.status}", ui[3] if "▶" in self.audio.status else ui[5], pw - 20)
            y += 1
        self.put(y, x, "─" * pw, ui[7])
        y += 1
        for step, msg, col in W.log:
            if y >= rows - 1:
                break
            self.put(y, x, f"{step:>6} ", ui[7])
            self.put(y, x + 7, msg, ui[col], pw - 7)
            y += 1

    def draw_status(self):
        rows, cols = self.scr.getmaxyx()
        ui = self.P.ui
        keys = (f" {VIEWS[self.view]} │ h help  q quit  ␣ pause  v view  m mute  a auto "
                f"{'●' if self.world.auto else '○'}  click: seed vortex  right-click: drop life ")
        self.put(rows - 1, 0, keys.ljust(cols), ui[7] | curses.A_REVERSE)

    def draw_help(self):
        rows, cols = self.scr.getmaxyx()
        lines = [
            "QUANTA — quantum cellular automata with neural life",
            "",
            "Each cell is a complex amplitude ψ: brightness = |ψ|, colour = phase.",
            "ψ follows a Ginzburg-Landau law (gain r, diffusion D, dispersion α,",
            "nonlinearity β) with a chiral twist τ, plus a growth law (λ, μ, σ)",
            "fed by neighbour interference (κ). ω spins every phase.",
            "γ decoherence collapses random cells (Born rule), η tunnels amplitude.",
            "Every epoch the universe scores itself and mutates its physics.",
            "Greek glyphs are neural lifeforms: they eat |ψ|², emit waves, hunt,",
            "breed with mutation and speciate. ⊗ marks entangled twin regions.",
            "",
            "␣ pause  . step  v view  +/- speed  m mute  a autonomous director",
            "r mutate laws  R random laws  1-5 presets  n big bang",
            "o observe (global collapse)  e entangle  f fluctuation",
            "x false-vacuum bubble  l panspermia (new species)",
            "mouse: left = seed vortex, right = drop a lifeform colony",
            "",
            "press any key",
        ]
        bw = max(len(s) for s in lines) + 4
        bh = len(lines) + 2
        y0 = max(0, (rows - bh) // 2)
        x0 = max(0, (cols - bw) // 2)
        ui = self.P.ui
        self.put(y0, x0, "╭" + "─" * (bw - 2) + "╮", ui[0])
        for i, s in enumerate(lines):
            self.put(y0 + 1 + i, x0, "│ " + s.ljust(bw - 4) + " │", ui[0 if i == 0 else 1])
        self.put(y0 + bh - 1, x0, "╰" + "─" * (bw - 2) + "╯", ui[0])


# ═══════════════════════════════ headless / offline modes ═════════════════════
def ascii_frame(world):
    U = world.U
    rows = [[RAMP[int(m * 9.99)] if m >= 0.05 else " " for m in r] for r in U.mag]
    for a in world.life.agents:
        sp = world.life.species.get(a.sp)
        if sp:
            rows[a.y][a.x] = sp.glyph
    return "\n".join("".join(r) for r in rows)


def parse_size(s):
    w, h = s.lower().split("x")
    return int(w), int(h)


def headless(args):
    w, h = parse_size(args.size)
    name, genes = PRESETS[(args.preset - 1) % len(PRESETS)]
    W = World(w, h, Rule(genes))
    t0 = time.monotonic()
    every = max(1, args.headless // 4)
    for i in range(1, args.headless + 1):
        W.step()
        if i % every == 0 or i == args.headless:
            el = time.monotonic() - t0
            print(f"\n── step {i}  epoch {W.evo.epoch}  laws {W.U.rule.name}  density {W.U.density:.3f}  "
                  f"activity {W.U.activity:.4f}  life {len(W.life.agents)}  species {len(W.life.species)}  "
                  f"{i / el:.1f} steps/s")
            print(ascii_frame(W))
    print("\nlog:")
    for step, msg, _ in reversed(W.log):
        print(f"  {step:>6}  {msg}")
    sc = compose(W)
    print(f"\nmusic now: {NOTE_NAMES[sc['root'] % 12]} {sc['scale_name']}, chord "
          f"{' '.join(note_name(m) for m in sc['chord'])}, {sc['bpm']} bpm")


def render_wav(args):
    w, h = parse_size(args.size)
    name, genes = PRESETS[(args.preset - 1) % len(PRESETS)]
    W = World(w, h, Rule(genes))
    syn = Synth()
    block = SR // 4
    nblocks = int(args.seconds * 4)
    out = []
    t_sim = t_syn = 0.0
    for b in range(nblocks):
        t = time.monotonic()
        for _ in range(3):           # ~12 sim steps per second of audio, like the live UI
            W.step()
        if b % 2 == 0:
            syn.apply(compose(W))
        t_sim += time.monotonic() - t
        t = time.monotonic()
        out.extend(syn.render(block))
        t_syn += time.monotonic() - t
    with wave.open(args.wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16(out, args.volume))
    peak = max(abs(v) for v in out)
    rms = math.sqrt(sum(v * v for v in out) / len(out))
    print(f"wrote {args.wav}: {args.seconds:.0f}s, peak {peak:.2f}, rms {rms:.3f}")
    print(f"synth cost {t_syn / args.seconds:.2f}s per audio-second (must be < 1 for realtime); "
          f"sim {3 * nblocks / t_sim:.1f} steps/s")
    print(f"epochs {W.evo.epoch}, life {len(W.life.agents)}, steps {W.U.steps}")
    for step, msg, _ in reversed(W.log):
        print(f"  {step:>6}  {msg}")


def main():
    ap = argparse.ArgumentParser(description="QUANTA: self-evolving quantum cellular automata + neural life + synth")
    ap.add_argument("--preset", type=int, default=1, help="starting physics preset 1-5")
    ap.add_argument("--mute", action="store_true", help="no sound")
    ap.add_argument("--volume", type=float, default=0.6)
    ap.add_argument("--seed", type=int)
    ap.add_argument("--duration", type=float, help="auto-quit after N seconds")
    ap.add_argument("--headless", type=int, metavar="STEPS", help="run without UI and print ASCII frames")
    ap.add_argument("--wav", metavar="PATH", help="render the soundtrack offline to a WAV file")
    ap.add_argument("--seconds", type=float, default=20.0)
    ap.add_argument("--size", default="110x36", help="universe size for headless/wav modes")
    args = ap.parse_args()
    if args.seed is not None:
        random.seed(args.seed)
    if args.wav:
        return render_wav(args)
    if args.headless:
        return headless(args)
    if not sys.stdout.isatty():
        sys.exit("QUANTA needs a real terminal (or use --headless / --wav).")
    locale.setlocale(locale.LC_ALL, "")
    os.environ.setdefault("ESCDELAY", "25")
    curses.wrapper(lambda scr: App(scr, args).run())


if __name__ == "__main__":
    main()
