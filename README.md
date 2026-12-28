# Wrongverse

**Be wrong. Watch the universe break.**

A ball rolls off a cliff. Draw what happens next. Wrongverse works out the law of physics that would make your drawing true, then runs a whole universe on it: basketball, fountains, the Moon. When everything falls apart, you turn your law down until the universe holds together, and you see why.

**[Play it](https://hasini0.github.io/wrongverse/)** · [Pitch deck](docs/wrongverse-pitch-deck.pdf) · English and Tiếng Việt · no account, nothing to install

![A student's line, the law it implies, the broken universe and the repair](docs/how-it-works.png)

## Why

In a classic study, over half of the university students tested had striking misconceptions about motion, including many who had taken physics ([McCloskey, Caramazza and Green, *Science*, 1980](https://cogneuro.psychology.fas.harvard.edu/publications/curvilinear-motion-absence-external-forces-na%C3%AFve-beliefs-about-motion-objects)). A red cross tells students that they are wrong. It does not show them what their idea would mean. Wrongverse does.

## What it does

| | |
|---|---|
| **Draw** | Four questions: a cliff, a snapped string, a ship with its engine off, two falling balls. You draw, tap or drag. You can also pick a ready-made answer. |
| **Infer** | The engine finds the law behind the line and shows its equation, for example `g = 0 until t = 1.24 s`. |
| **Visit** | Two or three scenes run on that law. Captions compute real consequences from your number: how far Earth coasts, how fast the space station falls. |
| **Repair** | One dial controls your law. At zero, the universe heals. Then your path and the real one run side by side, and you draw again. |
| **Teach** | A teacher opens a room, students scan a QR code, and every line lands on the wall in real time, grouped by belief. It pairs students who disagree and can run the class's most popular wrong universe. |

## How it works

One function, `step()` in [`js/law.js`](js/law.js), moves every body in every scene. It is Newton's law with six extra terms that are zero in our universe:

| Belief | Term |
|---|---|
| Motion gets tired | drag `−k·v` with nothing there to cause it |
| Gravity waits | no gravity until time `t` |
| Falling never speeds up | gravity sets a speed instead of an acceleration |
| Motion remembers curves | velocity keeps rotating after the string breaks |
| Circles fling outwards | velocity is turned towards the outside on release |
| Heavy falls faster | `a = 9.8 × (m / 70 kg)^n` |

To read a drawing, the engine runs this **backwards**. Each candidate law searches for the setting whose path lies closest to the sketch, and the closest path wins. A small handicap stops laws with a free knob from beating Newton by chance. Scribbles, backwards lines and lines that stop in mid-air are sent back.

There is no language model in the app. It runs on the student's device, offline once loaded (the live classroom needs a connection).

### How well does it read drawings?

`npm run eval` draws known laws with hand-like wobble, size and tilt errors, then asks the engine which law it was:

| Shakiness | Cliff (1,000 sketches) | String (600 sketches) |
|---|---|---|
| none | 100% | 100% |
| half | 100% | 100% |
| **normal** | **99.1%** | **100%** |
| double | 86.2% | 100% |

At double shakiness, most misses (101 of 138) are lines the engine sends back to be redrawn, not wrong answers. These are simulated sketches. We have not tested with real students yet.

### Classroom and privacy

Phones connect straight to the teacher's browser over WebRTC. The public PeerJS broker introduces the two sides and does not receive the answers. Students type a nickname, and answers live only in the teacher's open tab. Everything that arrives is checked for type, size and range before use.

## Run it

```bash
npm start      # http://localhost:8080
npm test       # 19 tests, no dependencies to install
npm run eval
```

It is a static site with no build step, so GitHub Pages can serve it as it is.

## What is simplified

- Air is ignored, and every question says so.
- Orbit scenes are time-lapses and not to scale. The numbers in the captions are worked out at real scale.
- "The sample class" is generated and labelled as made up.

## Business model

Free for students. Schools pay a planned $2 per student per year for the class wall and whole-school reports. See the [pitch deck](docs/wrongverse-pitch-deck.pdf).

## Credits

- [PeerJS](https://peerjs.com) (MIT), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT)
- Fonts: Bricolage Grotesque and Be Vietnam Pro (SIL Open Font License, texts in [`fonts/`](fonts)), packaged by [Fontsource](https://fontsource.org)
- Demo video: narration by [Kokoro](https://github.com/hexgrad/kokoro) (Apache 2.0), recorded with Puppeteer and FFmpeg. The music and sounds are synthesised by [`video/sound.py`](video/sound.py).
- Built with Claude Code by Anthropic, which wrote code, copy, the demo video and the deck.

MIT licence.
