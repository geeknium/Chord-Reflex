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

export interface ChordQuestion {
  root: string;
  type: 'Major' | 'Minor';
  inversion: string;
  displayNotes: string[];
  midiNotes: number[]; // relative to root
}

export interface TrainingSettings {
  selectedRoots: string[]; // ['C', 'C#', ...]
  includeMajor: boolean;
  includeMinor: boolean;
  inversions: string[]; // ['root', '1st', ...]
  questionCount: number;
  durationSeconds: number;
  isManualSkip: boolean;
  chordCount: number; // 1, 2, or 3
}

export function getChordMidiNotes(rootNote: string, type: 'Major' | 'Minor', inversion: string): number[] {
  const noteObj = NOTES.find(n => n.note === rootNote)!;
  let intervals = type === 'Major' ? [0, 4, 7] : [0, 3, 7];
  
  // Basic triad
  let midi = intervals.map(i => (noteObj.midiOffset + i) % 12);

  if (inversion === '1st') {
    midi = [midi[1], midi[2], (midi[0])].sort((a,b) => a-b);
  } else if (inversion === '2nd') {
    midi = [midi[2], (midi[0]), (midi[1])].sort((a,b) => a-b);
  }
  
  return Array.from(new Set(midi)).sort((a,b) => a-b);
}

export function generateQuestion(settings: TrainingSettings): ChordQuestion[] {
  const count = settings.chordCount || 1;
  const result: ChordQuestion[] = [];

  for (let i = 0; i < count; i++) {
    const root = settings.selectedRoots[Math.floor(Math.random() * settings.selectedRoots.length)];
    const availableTypes = [];
    if (settings.includeMajor) availableTypes.push('Major');
    if (settings.includeMinor) availableTypes.push('Minor');
    const type = availableTypes.length > 0 
      ? availableTypes[Math.floor(Math.random() * availableTypes.length)] as 'Major' | 'Minor'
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
