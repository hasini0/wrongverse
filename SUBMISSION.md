# Devpost submission: copy and paste

**Project name:** Wrongverse

**Elevator pitch:** Draw what you think happens. Wrongverse finds the law of physics that would make you right, then runs a whole universe on it until it breaks.

**Built with:** javascript, html5, css3, canvas, webrtc, peerjs, web-audio, node.js, github-pages, puppeteer, ffmpeg, kokoro, claude-code

**Try it out:** https://hasini0.github.io/wrongverse/ and https://github.com/hasini0/wrongverse

**Video:** (YouTube link) · **Pitch deck:** docs/wrongverse-pitch-deck.pdf · **Thumbnail:** docs/thumbnail.png

---

## Inspiration

If you believe that moving things get tired and stop, school gives you a red cross. But the belief is reasonable: everything you have ever pushed did stop. In a classic 1980 study, over half of the university students tested had striking misconceptions about motion, including many who had taken physics.

So we asked: what if a wrong answer took you somewhere?

## What it does

1. **Draw.** A ball rolls off a cliff. Draw its path.
2. **Get your law.** Wrongverse finds the law of physics that would make your line true, with a number in it: "g = 0 until t = 1.24 s".
3. **Visit your universe.** Basketball is ruined, fountains forget to fall, and the Moon lands on us in 4.8 days.
4. **Repair it.** Turn your law down until the universe holds together. See your path beside the real one, then draw again.

There are four questions, six kinds of wrong law and twelve universes, in English and Vietnamese.

**For teachers:** open a room and students join by QR code. Every line lands on the wall live, grouped by the belief behind it. Wrongverse pairs students who disagree, and one tap runs the class's most popular mistake for everyone.

## How we built it

One equation of motion drives every scene: Newton's law plus six extra terms that are zero in our universe. To read a drawing we run it backwards. Each candidate law searches for the setting whose path lies closest to the sketch, and the closest one wins. Scribbles that fit nothing are refused.

It is plain JavaScript and Canvas with no build step, and there is no language model in the app. Classrooms use WebRTC, so answers travel straight from phone to teacher and are not stored on a server.

## Challenges

- **Shaky hands.** A flexible wrong law can always bend a little closer to a wobbly line than Newton can. We added a small handicap for laws with a free setting, then tested on 1,600 simulated sketches: 1,592 were matched to the right kind of law.
- **Staying honest.** We planned a scene where fireworks lose their swirl if circles fling things outwards. Running the law showed that they still swirl, so we cut it.
- **Slow connections.** The service that introduces phones to the teacher sometimes took over four seconds, and early students were turned away. Both sides now retry.

## Accomplishments

- The wrong universes are simulated from the student's own number, not pre-made animations.
- "Heavy falls faster" defeats itself: tie a light ball to a heavy one and the law predicts both faster and slower. Galileo's argument, now playable.

## What we learned

A wrong answer holds more information than a right one. It tells you what the student believes, and that is what a teacher needs to know.

## Business model

- **Students:** free.
- **Schools:** a planned $2 per student per year for the live class wall and whole-school reports.
- **Market:** Vietnam has about 6.7 million lower secondary students. Reaching 10% of them would bring in about $1.34 million a year.
- **Costs:** the simulation runs on students' devices, so serving more of them costs very little.
- **Growth:** every broken universe has a share link.

## What's next

Trials with real students, since our accuracy test used simulated sketches. Then whole-school reports, matching to the Vietnamese curriculum, and new subjects such as circuits, evolution, and supply and demand.

## Credits

PeerJS (MIT), qrcode-generator (MIT), Bricolage Grotesque and Be Vietnam Pro (OFL). Demo video: Kokoro voice (Apache 2.0), Puppeteer, FFmpeg, original synthesised music. Built with Claude Code by Anthropic, which wrote code, copy, the video and the deck.

Sources: McCloskey, Caramazza and Green, Science 210 (1980). Hake, American Journal of Physics 66 (1998). Student numbers: Hanoi Times.
