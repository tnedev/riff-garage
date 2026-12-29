# Riff Garage

**A free, open-source guitar game for your browser.** Plug in a real electric guitar, play along to songs, and the game listens to the notes and chords you play. A Rocksmith-style way to learn guitar, with nothing to install.

![Playing chords in the easy view](docs/play.png)

## What it does

- **Famous songs.** Play along to the original records of 58 rock and pop classics, through their YouTube videos. In 42 of them every chord comes at the exact moment it has on the record, so the notes stay with the band when it speeds up.
- **Your own music.** Add an MP3 or any other audio file. The game works out the beat and makes a good guess at the chords. The file never leaves your computer.
- **50 built-in songs** with a full band of recorded drums, bass, guitar and piano.
- **Real-time note and chord detection.** It adapts to your timing, and to a guitar that is slightly out of tune.
- **Down and up strokes** shown for every note and strum.
- **Eases you in.** Start with one note per chord. Strings, power chords and full chords join as you improve.
- **Guitar school.** 24 lessons on chords, strumming, scales and music theory, with tests that listen to your guitar.
- **Tuner and amp simulator** with clean, blues, rock and metal sounds.

| School | Songs |
|---|---|
| ![Guitar school](docs/school.png) | ![Song list](docs/songs.png) |

## Start

You need Chrome, Python 3, and a guitar cable or audio interface. The Rocksmith Real Tone Cable is found automatically. Any other input can be chosen under **Amp**.

```bash
git clone https://github.com/tnedev/riff-garage.git
cd riff-garage
python3 server.py
```

Open http://localhost:8792, press **Connect guitar**, tune up, and play. The space bar pauses. Wired headphones or speakers work best, because Bluetooth adds too much delay.

## How it works

Plain JavaScript and the Web Audio API, with no build step and no dependencies. Pitch is found with YIN, chords by checking the overtones of each string. Run the tests with `npm test`.

The exact chord times in `timings.js` are built from open research data with `tools/make_timings.js`. To add a song, put its annotation file and video in `tools/songs.json`.

Contributions are welcome, especially new songs (`songs.js`, `tools/songs.json`) and lessons (`lessons.js`). Please only add music that is original, in the public domain or freely licensed. For famous songs, add chord names only.

## Credits and licence

Code: [MIT](LICENSE). Instrument recordings: CC0, by [Karoryfer Samples and Versilian Studios](samples/README.md). Chord times: [McGill Billboard](https://ddmal.music.mcgill.ca/research/The_McGill_Billboard_Project_(Chord_Analysis_Dataset)/) (CC0), and Isophonics, uspop2002 and Rock Corpus annotations through [ChoCo](https://github.com/smashub/choco) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). The chords were simplified for guitar and the beats were counted by this project. Famous songs stream from YouTube and belong to their owners. No recordings, lyrics or tabs of them are included here.

Not affiliated with Ubisoft. Rocksmith is a trademark of Ubisoft Entertainment.
