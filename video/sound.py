"""Original music and effects, synthesised here, mixed under the narration. Nothing to license."""
import json, wave, numpy as np
SR = 48000; T = json.load(open('work/timeline.json')); L = {l['id']: l for l in T['lines']}; seg = {s['name']: s for s in T['segs']}; N = int(T['duration'] * SR); m = np.zeros(N); fx = np.zeros(N); rng = np.random.default_rng(5)
f = lambda n: 440 * 2 ** ((n - 69) / 12)
def put(b, t, x):
    i = int(t * SR)
    if 0 <= i < N: x = x[:N - i]; b[i:i + len(x)] += x
def env(d, a=.005, k=6): q = np.arange(int(d * SR)) / SR; return q, np.minimum(q / a, 1) * np.exp(-k * q) * np.minimum((d - q) / .03, 1)
def marimba(n, g=.1, d=.7): q, e = env(d, .003, 7); return g * e * (np.sin(2 * np.pi * f(n) * q) + .35 * np.sin(2 * np.pi * f(n) * 3.93 * q) * np.exp(-18 * q))
def pluck(n, g=.16, d=.4): q, e = env(d, .004, 9); return g * e * (np.sin(2 * np.pi * f(n) * q) + .4 * np.sin(4 * np.pi * f(n) * q))
def kick(): q, e = env(.22, .001, 14); return .34 * e * np.sin(2 * np.pi * (52 * q + 9 * (1 - np.exp(-35 * q))))
def shaker(g=.018): x = rng.normal(size=2400); return g * np.diff(x, prepend=0) * np.exp(-np.arange(2400) / 420)
def pad(ns, d, g=.03): q = np.arange(int(d * SR)) / SR; e = np.minimum(q / .8, 1) * np.minimum((d - q) / .8, 1); return g * e * sum(np.sin(2 * np.pi * f(n) * q) + .5 * np.sin(2 * np.pi * f(n) * 1.004 * q) for n in ns)
beat = 60 / 112; prog = [[48, 60, 64, 67, 72], [45, 57, 60, 64, 69], [41, 57, 60, 65, 69], [43, 59, 62, 67, 71]]; pat = [1, 3, 2, 4, 3, 2, 4, 3]
def groove(t, end, drums, level=1.0):
    b = 0
    while t < end - .05:
        c = prog[(b // 8) % 4]; k = b % 8
        if t < end: put(m, t, level * marimba(c[pat[k]] + (12 if (b // 8) % 2 else 0), .085))
        if k in (0, 3, 6): put(m, t, level * pluck(c[0], .17))
        if drums and k in (0, 4): put(m, t, kick())
        if drums: put(m, t, shaker(.026 if k % 2 else .012))
        t += beat / 2; b += 1
a6 = L['a6']['s'] - .1
for k in range(2): put(m, k * 2.6, pad([38, 45, 50, 53], 3.2, .04))
groove(seg['paper']['from'], a6 - .5, False, .75); groove(a6, L['b2']['s'] - .1, True)
groove(L['b2']['s'] + .1, L['b4']['s'], False, .6); groove(L['b4']['s'], L['b7']['s'] - .3, True)
put(m, L['b7']['s'] - .3, pad([45, 52, 57, 60], L['b7']['e'] - L['b7']['s'] + .4, .035)); groove(L['b8']['s'] - .6, seg['fit']['from'], True); groove(seg['fit']['from'], seg['teach']['from'], False, .8); groove(seg['teach']['from'], T['duration'] - 2.6, True)
put(m, T['duration'] - 2.6, pad([48, 55, 60, 64, 72], 2.6, .05)); [put(m, T['duration'] - 2.6 + i * .06, marimba(n, .13, 1.6)) for i, n in enumerate((60, 64, 67, 72, 76))]
def tick(t): put(fx, t, .22 * rng.normal(size=260) * np.exp(-np.arange(260) / 34)); put(fx, t, pluck(84, .05, .12))
def boom(t, g=.5): q, e = env(1.3, .002, 4); put(fx, t, g * e * np.sin(2 * np.pi * (40 * q + 12 * (1 - np.exp(-11 * q)))))
def whoosh(t, d=.5, g=.2): n = int(d * SR); x = np.convolve(rng.normal(size=n), np.ones(30) / 30, 'same'); put(fx, t, g * x * np.sin(np.linspace(0, np.pi, n)) ** 2 * 2)
def chime(t, g=.11): [put(fx, t + i * .08, marimba(n, g, 1.2)) for i, n in enumerate((72, 76, 79, 84))]
def pen(t, d): n = int(d * SR); x = np.diff(rng.normal(size=n), prepend=0); put(fx, t, .02 * x * (.6 + .4 * np.sin(np.arange(n) / SR * 40)))
boom(3.6); pen(seg['paper']['from'] + .8, 1.8); boom(L['a3']['s'] + .6, .35); boom(a6, .55); chime(a6 + .1)
pen(L['b1']['e'] - .1, 1.7); [tick(L[a]['s'] + o) for a, o in (('b2', .25), ('b4', -.1), ('b5', -.35), ('b6', -.35), ('b7', -.35), ('b8', -.1), ('b9', -.1), ('b10', -.15), ('e1', 1.6), ('e3', 2.9), ('f1', 1.0))]
chime(L['b2']['s'] + .4, .08); [whoosh(L[a]['s'] + o) for a, o in (('b4', -.1), ('b5', -.35), ('b6', -.35), ('c1', -.4), ('c2', -.3), ('e3', 2.9), ('g1', -.3))]
pen(L['b9']['e'] - .1, 1.1); chime(L['b7']['s'] + 4.6); chime(L['b10']['s'] - .05, .13)
[put(fx, L['e1']['s'] + 1.65 + i * .07, pluck(72 + [0, 2, 4, 7, 9][i % 5] + 12 * (i // 12), .06, .15)) for i in range(24)]
[boom(L['g2']['s'] + .5 + i * .35, .16 + .06 * i) for i in range(3)]; whoosh(seg['end']['from'] - .2, .8, .3)
vo = np.zeros(N); duck = np.ones(N)
for l in T['lines']:
    w = wave.open(f"work/{l['id']}.wav"); r = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; x = np.interp(np.arange(int(len(x) * SR / r)) * r / SR, np.arange(len(x)), x); put(vo, l['s'], x); duck[int((l['s'] - .12) * SR):int((l['e'] + .12) * SR)] = .36
duck = np.convolve(duck, np.ones(9600) / 9600, 'same'); fade = np.minimum((N - np.arange(N)) / (.8 * SR), 1); bed = m * duck * 2.0 + fx * 1.15; mix = np.tanh((vo * 2.6 + bed) * fade); mix *= .88 / abs(mix).max()
v = np.abs(vo) > .02; print('voice above music and effects: %.1f dB' % (20 * np.log10(np.sqrt(((vo * 2.6)[v] ** 2).mean()) / np.sqrt((bed[v] ** 2).mean()))))
w = wave.open('work/audio.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
