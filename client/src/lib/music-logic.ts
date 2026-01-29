// Helper functions for music theory logic

export const NOTES = [
  { note: 'C', display: 'C', midiOffset: 0 },
  { note: 'C#', display: 'C♯ / D♭', midiOffset: 1 },
  { note: 'D', display: 'D', midiOffset: 2 },
  { note: 'D#', display: 'D♯ / E♭', midiOffset: 3 },
  { note: 'E', display: 'E', midiOffset: 4 },
  { note: 'F', display: 'F', midiOffset: 5 },
  { note: 'F#', display: 'F♯ / G♭', midiOffset: 6 },
  { note: 'G', display: 'G', midiOffset: 7 },
  { note: 'G#', display: 'G♯ / A♭', midiOffset: 8 },
  { note: 'A', display: 'A', midiOffset: 9 },
  { note: 'A#', display: 'A♯ / B♭', midiOffset: 10 },
  { note: 'B', display: 'B', midiOffset: 11 },
];

export const INVERSIONS = [
  { id: 'root', label: 'Root Position' },
  { id: '1st', label: '1st Inversion' },
  { id: '2nd', label: '2nd Inversion' },
  { id: '3rd', label: '3rd Inversion' },
];

export type ChordType = 'Major' | 'Minor' | 'Dominant 7th' | 'Major 7th' | 'Minor 7th' | 'Diminished' | 'Augmented';

export interface ChordQuestion {
  root: string;
  type: ChordType;
  inversion: string;
  displayNotes: string[];
  midiNotes: number[]; // relative to root
}

export interface TrainingSettings {
  selectedRoots: string[]; // ['C', 'C#', ...]
  chordTypes: ChordType[]; // ['Major', 'Minor', ...]
  inversions: string[]; // ['root', '1st', ...]
  questionCount: number;
  durationSeconds: number;
  isManualSkip: boolean;
  chordCount: number; // 1, 2, or 3
  skipOnMistakes?: number; // 0 or undefined means disabled
}

export function getChordMidiNotes(rootNote: string, type: ChordType, inversion: string): number[] {
  const noteObj = NOTES.find(n => n.note === rootNote)!;
  let intervals: number[] = [0, 4, 7];
  
  switch (type) {
    case 'Major': intervals = [0, 4, 7]; break;
    case 'Minor': intervals = [0, 3, 7]; break;
    case 'Dominant 7th': intervals = [0, 4, 7, 10]; break;
    case 'Major 7th': intervals = [0, 4, 7, 11]; break;
    case 'Minor 7th': intervals = [0, 3, 7, 10]; break;
    case 'Diminished': intervals = [0, 3, 6]; break;
    case 'Augmented': intervals = [0, 4, 8]; break;
  }
  
  // Use absolute MIDI notes starting from Middle C (60)
  let midi = intervals.map(i => 60 + noteObj.midiOffset + i);

  if (inversion === '1st' && midi.length >= 3) {
    midi = [midi[1], midi[2], ...midi.slice(3), midi[0] + 12];
  } else if (inversion === '2nd' && midi.length >= 3) {
    midi = [midi[2], ...midi.slice(3), midi[0] + 12, midi[1] + 12];
  } else if (inversion === '3rd' && midi.length >= 4) {
    midi = [midi[3], midi[0] + 12, midi[1] + 12, midi[2] + 12];
  }
  
  return midi.sort((a,b) => a-b);
}

export function generateQuestion(settings: TrainingSettings): ChordQuestion[] {
  const count = settings.chordCount || 1;
  const result: ChordQuestion[] = [];

  for (let i = 0; i < count; i++) {
    const root = settings.selectedRoots[Math.floor(Math.random() * settings.selectedRoots.length)];
    const type = settings.chordTypes.length > 0 
      ? settings.chordTypes[Math.floor(Math.random() * settings.chordTypes.length)]
      : 'Major';
    const inv = settings.inversions.length > 0
      ? settings.inversions[Math.floor(Math.random() * settings.inversions.length)]
      : 'root';
    
    const noteObj = NOTES.find(n => n.note === root) || { note: root, display: root, midiOffset: 0 };
    
    result.push({
      root,
      type,
      inversion: inv,
      displayNotes: [noteObj.display],
      midiNotes: getChordMidiNotes(root, type, inv)
    });
  }

  return result;
}

export function checkChord(playedMidi: number[], targetMidi: number[]): boolean {
  if (playedMidi.length === 0) return false;
  
  const sortedPlayed = [...playedMidi].sort((a, b) => a - b);
  const sortedTarget = [...targetMidi].sort((a, b) => a - b);

  if (sortedPlayed.length !== sortedTarget.length) return false;

  // Normalize structure: relative distance from the lowest note
  const basePlayed = sortedPlayed[0];
  const baseTarget = sortedTarget[0];

  const relativePlayed = sortedPlayed.map(n => n - basePlayed);
  const relativeTarget = sortedTarget.map(n => n - baseTarget);

  const structureMatches = relativePlayed.every((n, i) => n === relativeTarget[i]);
  if (!structureMatches) return false;

  // The bottom note must be the correct pitch class
  return (sortedPlayed[0] % 12) === (sortedTarget[0] % 12);
}

export function identifyChord(midiNotes: number[]): string {
  if (midiNotes.length === 0) return "";
  
  const normalized = Array.from(new Set(midiNotes.map(n => n % 12))).sort((a, b) => a - b);
  
  // Try each note as root
  for (let i = 0; i < normalized.length; i++) {
    const root = normalized[i];
    const rootName = NOTES.find(n => n.midiOffset === root)?.display || "";
    
    // Relative intervals from this root
    const intervals = normalized.map(n => (n - root + 12) % 12).sort((a, b) => a - b);
    const intervalStr = intervals.join(',');

    // Triads
    if (intervalStr === "0,4,7") return `${rootName} Major`;
    if (intervalStr === "0,3,7") return `${rootName} Minor`;
    if (intervalStr === "0,3,6") return `${rootName} Diminished`;
    if (intervalStr === "0,4,8") return `${rootName} Augmented`;
    
    // 7ths
    if (intervalStr === "0,4,7,10") return `${rootName} Dom 7`;
    if (intervalStr === "0,4,7,11") return `${rootName} Maj 7`;
    if (intervalStr === "0,3,7,10") return `${rootName} Min 7`;
    if (intervalStr === "0,3,6,9") return `${rootName} Dim 7`;
    if (intervalStr === "0,3,6,10") return `${rootName} m7b5`;
  }

  // Fallback to list of notes if no chord recognized
  return midiNotes
    .map(n => NOTES.find(note => note.midiOffset === (n % 12))?.note || "")
    .filter(Boolean)
    .join(" ");
}
