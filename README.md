# Klavier — Typing Piano

A full-featured piano you play with your computer keyboard, built with plain
HTML, CSS, and JavaScript (no build step, no dependencies to install).

## Project structure

```
klavier-project/
├── index.html          Page markup and layout
├── css/
│   └── styles.css      All visual styling (wood/brass console, keys, panels)
└── js/
    └── app.js          All behavior: audio engine, key mapping, MIDI,
                         effects, looper, practice mode, visualizer
```

## Running it

No server or build tools are required.

- **Quickest:** double-click `index.html` to open it directly in a browser.
  Note: some browsers restrict the Web MIDI API (real MIDI keyboard support)
  on pages opened directly from disk (`file://`). Everything else — audio,
  the on-screen keyboard, recording, the looper, effects — works fine this
  way.
- **Full functionality (recommended):** serve the folder over a local
  web server so MIDI and fonts load exactly as intended:
  ```bash
  cd klavier-project
  python3 -m http.server 8000
  ```
  Then open `http://localhost:8000` in your browser.

## Keyboard mapping

Two full octaves, twelve keys each:

- **Left hand:** `A S D F G H J` (white keys), `W E T Y U` (black keys)
- **Right hand:** `K L ; ' \ M ,` (white keys), `I O P [ ]` (black keys)

Hold **Space** (or click the on-screen SUSTAIN pedal) to sustain notes.
**Arrow Up / Arrow Down** or the Octave buttons shift both hands together.

## Features

- 10 synthesized voices: Grand Piano, Electric Piano, Organ, Jazz Organ,
  Strings, Brass, Bass, Choir/Pad, Music Box, Synth Lead
- Dual (layer two voices) and Split (separate left-hand voice below a
  chosen note) keyboard modes
- Transpose and Octave shift
- Effects rack: distortion, chorus, delay
- Custom ADSR envelope editor
- Scale highlighting and a practice/trainer mode with live accuracy and
  notes-per-minute stats
- A small rhythm/drum machine (Pop, Rock, Jazz Swing, Latin, Ballad, or a
  plain click) with adjustable tempo
- A single-take recorder plus a 4-track looper
- Real MIDI keyboard input via the Web MIDI API
- A falling-notes visualizer for anything you record and play back
- Fully responsive: the keyboard resizes to fit any screen width

## Practice chord progressions

Open **Chord progression trainer**, pick **C major** or **F♯ major**, choose a
pattern, and select **Start chords**. The trainer highlights the piano keys and
shows the matching computer keys. Hold all three keys together, then release
them before playing the next chord. If your computer keyboard cannot register
all three keys at once, enable **One note at a time** and play the same notes
separately. The pitch you hear is graded, so the hints adapt to transpose.

Try **I–V–vi–IV** in C first: **C → G → Am → F**. Once you recognize the
pattern, try it in F♯: **F♯ → C♯ → D♯m → B**. For a worship feel, select
Grand Piano, optionally layer Choir / Pad, and play slowly with the click.
For praise, try a brighter voice and short chord hits over the Pop rhythm.
The trainer checks notes, not timing.

## Learn a built-in song

In **Song lessons**, select **Twinkle, Twinkle, Little Star**, the opening of
**Ode to Joy**, or a simplified opening of **Amazing Grace**. These are melodies,
not full arrangements. Select **Listen** for a piano demo at your chosen speed,
or **Practice** for the next piano note and the matching typing key. Practice
waits for the correct note and accepts any octave, so you can focus on the
melody before working on timing. No recording, account, or internet is needed.
The traditional *New Britain* tune for Amazing Grace is documented by
[Hymnary](https://hymnary.org/tune/new_britain).

## Try falling chords with a built-in song

Open **Song Coach**, choose **Twinkle, Twinkle, Little Star**, **Ode to Joy**,
or **Amazing Grace** from **Built-in song**, then press play. Each practice
arrangement includes a two-beat count-in, a synthesized backing track and
curated chord cues. No file is needed. Try the speed selector if the cues
are too fast. If your keyboard drops a key when you hold three together, switch
on **One note at a time**. One computer key falls at a time; tap it near the
play line to reveal the next key. A chord scores after all three notes. **Show detected keys** lets you see which keys the browser
receives; no keys are stored or sent anywhere.

## Play along with an imported song

1. Open **Song Coach** and choose a WAV or MP3 (up to 32 MB and four minutes).
   Audio is decoded and analyzed locally. It is not uploaded.
2. The coach estimates a steady tempo and a grid of major and minor triads.
   If needed, adjust **BPM**, **First beat**, or **Beats per cue** and rebuild.
   Rebuilding replaces any chord corrections. To fix just one, select a cue
   and choose a different chord or **No chord**.
3. Press play. Follow the falling cues and hold the displayed computer keys
   together at the play line. Try **60%** speed to start.

Estimates are most useful on short, steady clips with clear harmony. The coach
does not yet handle variable tempo, chord extensions, live system audio, or
automatic sound selection. Chart edits last until the page is reloaded.

## Editing

Everything is plain, unminified code, organized in a few files, so you can
open `css/styles.css` or `js/app.js` in any text editor and change colors,
voices, key mappings, or add new features directly.
