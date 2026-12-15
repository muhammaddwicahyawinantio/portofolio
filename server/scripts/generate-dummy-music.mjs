import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';

const execFileAsync = promisify(execFile);

const OUT_DIR = path.resolve(process.cwd(), 'server/seed-assets/music');
const SAMPLE_RATE = 22050;
const DURATION_SEC = 30;

const TRACKS = [
  {
    slug: 'midnight-compile',
    bpm: 76,
    chords: [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G6
      [164.81, 196.0, 246.94, 293.66], // Em7
    ],
    motif: 'rings',
    dark: true,
  },
  {
    slug: 'soft-reboot',
    bpm: 84,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [196.0, 246.94, 293.66, 349.23], // G7sus4
    ],
    motif: 'grid',
    dark: false,
  },
  {
    slug: 'merge-conflict-blues',
    bpm: 72,
    chords: [
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [155.56, 196.0, 233.08, 293.66], // Ebmaj7
      [130.81, 155.56, 196.0, 233.08], // Cm7
      [146.83, 174.61, 220.0, 261.63], // Dm7
    ],
    motif: 'bars',
    dark: true,
  },
  {
    slug: 'coffee-and-console',
    bpm: 90,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
    ],
    motif: 'orbit',
    dark: false,
  },
];

function buildWavBuffer(bpm, chords) {
  const numSamples = SAMPLE_RATE * DURATION_SEC;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 4, 'ascii');
  header.writeUInt32LE(36 + numSamples * 2, 4);
  header.write('WAVE', 8, 4, 'ascii');
  header.write('fmt ', 12, 4, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // Mono
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 4, 'ascii');
  header.writeUInt32LE(numSamples * 2, 40);

  const pcm = Buffer.alloc(numSamples * 2);
  const beatSec = 60 / bpm;
  const chordSec = beatSec * 4;

  let seed = 1337;
  const noise = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };

  for (let i = 0; i < numSamples; i++) {
    const t = i / SAMPLE_RATE;
    const chordIdx = Math.floor(t / chordSec) % chords.length;
    const chordLocal = (t % chordSec) / chordSec;
    const chordEnv = Math.sin(Math.PI * Math.min(1, chordLocal / 0.15)) * (1 - 0.15 * chordLocal);
    const notes = chords[chordIdx];

    // Warm electric-piano / pad chord
    let pad = 0;
    for (let n = 0; n < notes.length; n++) {
      const f = notes[n];
      pad += Math.sin(2 * Math.PI * f * t) * 0.16;
      pad += Math.sin(2 * Math.PI * f * 2 * t) * 0.04;
    }
    pad *= chordEnv;

    // Gentle lo-fi kick on beats 0 & 2
    const beatPos = (t % (beatSec * 2)) / beatSec;
    let kick = 0;
    if (beatPos < 0.18) {
      const kEnv = Math.exp(-beatPos * 26);
      const kFreq = 48 + 75 * Math.exp(-beatPos * 35);
      kick = Math.sin(2 * Math.PI * kFreq * beatPos) * kEnv * 0.35;
    }

    // Soft hi-hat on 8th notes
    const eighthPos = t % (beatSec * 0.5);
    const hatEnv = eighthPos < 0.04 ? Math.exp(-eighthPos * 120) : 0;
    const hat = noise() * hatEnv * 0.08;

    // Gentle fade in/out for seamless loop
    const fade = Math.min(1, t / 0.25, (DURATION_SEC - t) / 0.25);
    const sample = Math.max(-0.95, Math.min(0.95, (pad + kick + hat) * fade));
    pcm.writeInt16LE(Math.round(sample * 32767), i * 2);
  }

  return Buffer.concat([header, pcm]);
}

function buildThumbnailSvg(track, index) {
  const bg = track.dark ? '#121212' : '#f2f2f0';
  const bg2 = track.dark ? '#2b2b2b' : '#d2d2ce';
  const ink = track.dark ? '#fafafa' : '#0a0a0a';
  const mut = track.dark ? '#8a8a8a' : '#4a4a4a';

  let shape = '';
  if (track.motif === 'rings') {
    shape = `
      <circle cx="400" cy="400" r="240" fill="none" stroke="${ink}" stroke-width="2" opacity="0.22"/>
      <circle cx="400" cy="400" r="170" fill="none" stroke="${ink}" stroke-width="18" opacity="0.85"/>
      <circle cx="400" cy="400" r="68" fill="${ink}"/>
      <circle cx="400" cy="400" r="18" fill="${bg}"/>
    `;
  } else if (track.motif === 'grid') {
    shape = `
      <rect x="140" y="140" width="220" height="220" fill="${ink}" opacity="0.9"/>
      <rect x="440" y="140" width="220" height="220" fill="none" stroke="${ink}" stroke-width="3"/>
      <rect x="140" y="440" width="220" height="220" fill="none" stroke="${ink}" stroke-width="3" opacity="0.5"/>
      <circle cx="550" cy="550" r="110" fill="${ink}" opacity="0.75"/>
    `;
  } else if (track.motif === 'bars') {
    const heights = [180, 320, 240, 400, 280, 360, 200];
    shape = heights
      .map(
        (h, idx) =>
          `<rect x="${135 + idx * 80}" y="${400 - h / 2}" width="44" height="${h}" rx="22" fill="${ink}" opacity="${0.3 + idx * 0.1}"/>`
      )
      .join('');
  } else {
    shape = `
      <ellipse cx="400" cy="400" rx="280" ry="120" transform="rotate(-24 400 400)" fill="none" stroke="${ink}" stroke-width="3" opacity="0.35"/>
      <ellipse cx="400" cy="400" rx="240" ry="100" transform="rotate(24 400 400)" fill="none" stroke="${ink}" stroke-width="2" opacity="0.65"/>
      <circle cx="400" cy="400" r="92" fill="${ink}"/>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="800" height="800" fill="url(#g)"/>
    ${shape}
    <text x="48" y="752" font-family="monospace" font-size="22" fill="${mut}" letter-spacing="4">0${index + 1} / WORK SESSION</text>
  </svg>`;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  for (let i = 0; i < TRACKS.length; i++) {
    const t = TRACKS[i];
    const wavPath = path.join(OUT_DIR, `${t.slug}.wav`);
    const mp3Path = path.join(OUT_DIR, `${t.slug}.mp3`);
    const webpPath = path.join(OUT_DIR, `${t.slug}.webp`);

    const wavBuf = buildWavBuffer(t.bpm, t.chords);
    await fs.writeFile(wavPath, wavBuf);

    await execFileAsync('ffmpeg', [
      '-y',
      '-i',
      wavPath,
      '-codec:a',
      'libmp3lame',
      '-b:a',
      '64k',
      '-ac',
      '1',
      '-ar',
      String(SAMPLE_RATE),
      mp3Path,
    ]);
    await fs.unlink(wavPath);

    const svg = buildThumbnailSvg(t, i);
    await sharp(Buffer.from(svg)).resize(800, 800).webp({ quality: 86 }).toFile(webpPath);

    const mp3Stat = await fs.stat(mp3Path);
    const webpStat = await fs.stat(webpPath);
    console.log(
      `Generated ${t.slug}: mp3=${Math.round(mp3Stat.size / 1024)}KB, webp=${Math.round(webpStat.size / 1024)}KB`
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
