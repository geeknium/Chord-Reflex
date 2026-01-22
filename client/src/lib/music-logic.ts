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
  
  let midi = intervals.map(i => (noteObj.midiOffset + i) % 12);

  if (inversion === '1st' && midi.length >= 3) {
    midi = [...midi.slice(1), midi[0]].sort((a,b) => a-b);
  } else if (inversion === '2nd' && midi.length >= 3) {
    midi = [...midi.slice(2), ...midi.slice(0, 2)].sort((a,b) => a-b);
  } else if (inversion === '3rd' && midi.length >= 4) {
    midi = [...midi.slice(3), ...midi.slice(0, 3)].sort((a,b) => a-b);
  }
  
  return Array.from(new Set(midi)).sort((a,b) => a-b);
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
  
  // Normalize played notes to single octave
  const normalizedPlayed = Array.from(new Set(playedMidi.map(m => m % 12))).sort((a,b) => a-b);
  const normalizedTarget = Array.from(new Set(targetMidi.map(m => m % 12))).sort((a,b) => a-b);

  if (normalizedPlayed.length !== normalizedTarget.length) return false;
  return normalizedPlayed.every((n, i) => n === normalizedTarget[i]);
}
