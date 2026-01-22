// Helper functions for music theory logic

export const NOTES = [
  { note: 'C', display: 'C' },
  { note: 'C#', display: 'C♯ / D♭' },
  { note: 'D', display: 'D' },
  { note: 'D#', display: 'D♯ / E♭' },
  { note: 'E', display: 'E' },
  { note: 'F', display: 'F' },
  { note: 'F#', display: 'F♯ / G♭' },
  { note: 'G', display: 'G' },
  { note: 'G#', display: 'G♯ / A♭' },
  { note: 'A', display: 'A' },
  { note: 'A#', display: 'A♯ / B♭' },
  { note: 'B', display: 'B' },
];

export const INVERSIONS = [
  { id: 'root', label: 'Root Position' },
  { id: '1st', label: '1st Inversion' },
  { id: '2nd', label: '2nd Inversion' },
  { id: '3rd', label: '3rd Inversion' },
];

export interface ChordQuestion {
  notes: string[];
  type: 'Major' | 'Minor';
  inversion: string;
}

export interface TrainingSettings {
  selectedRoots: string[]; // ['C', 'F#', ...]
  includeMajor: boolean;
  includeMinor: boolean;
  inversions: string[]; // ['root', '1st', ...]
  questionCount: number;
  durationSeconds: number;
  isManualSkip: boolean;
  chordCount: number; // 1, 2, or 3
}

export function generateQuestion(settings: TrainingSettings): ChordQuestion[] {
  const count = settings.chordCount || 1;
  const result: ChordQuestion[] = [];

  for (let i = 0; i < count; i++) {
    // 1. Pick a root note
    const root = settings.selectedRoots[Math.floor(Math.random() * settings.selectedRoots.length)];
    
    // 2. Pick type (Major/Minor)
    const availableTypes = [];
    if (settings.includeMajor) availableTypes.push('Major');
    if (settings.includeMinor) availableTypes.push('Minor');
    
    // Fallback if user selected nothing (should be prevented in UI)
    const type = availableTypes.length > 0 
      ? availableTypes[Math.floor(Math.random() * availableTypes.length)] as 'Major' | 'Minor'
      : 'Major';

    // 3. Pick inversion
    const inv = settings.inversions.length > 0
      ? settings.inversions[Math.floor(Math.random() * settings.inversions.length)]
      : 'root';
    
    // 4. Format display
    // Find display name
    const noteObj = NOTES.find(n => n.note === root) || { note: root, display: root };
    
    result.push({
      notes: [noteObj.display],
      type,
      inversion: inv
    });
  }

  return result;
}
