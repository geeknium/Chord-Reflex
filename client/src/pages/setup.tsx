import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { MusicCheckbox } from "@/components/ui/music-checkbox";
import { MusicSwitch } from "@/components/ui/music-switch";
import { MusicSlider } from "@/components/ui/music-slider";
import { NOTES, INVERSIONS, type TrainingSettings, type ChordType } from "@/lib/music-logic";
import { Play, Settings2, Music2, Clock, Hash, CheckCircle2, BarChart3, X } from "lucide-react";
import { cn } from "@/lib/utils";

// Default settings
const DEFAULT_SETTINGS: TrainingSettings = {
  selectedRoots: NOTES.map(n => n.note),
  chordTypes: ['Major', 'Minor'],
  inversions: ['root'],
  questionCount: 20,
  durationSeconds: 5,
  isManualSkip: false,
  chordCount: 1,
  skipOnMistakes: 0,
};

const CHORD_TYPES: ChordType[] = ['Major', 'Minor', 'Dominant 7th', 'Major 7th', 'Minor 7th', 'Diminished', 'Augmented'];

export default function Setup() {
  const [, setLocation] = useLocation();
  
  // Local state for form
  const [settings, setSettings] = useState<TrainingSettings>(() => {
    // Try to load from localStorage
    const saved = localStorage.getItem("chord-trainer-settings");
    if (saved) {
      const parsed = JSON.parse(saved);
      // Migrate old settings
      if (!parsed.chordTypes) {
        parsed.chordTypes = [];
        if (parsed.includeMajor) parsed.chordTypes.push('Major');
        if (parsed.includeMinor) parsed.chordTypes.push('Minor');
      }
      return parsed;
    }
    return DEFAULT_SETTINGS;
  });

  const handleStart = () => {
    // Validate
    if (settings.selectedRoots.length === 0) {
      alert("Please select at least one root note.");
      return;
    }
    if (settings.chordTypes.length === 0) {
      alert("Please select at least one chord quality.");
      return;
    }
    if (settings.inversions.length === 0) {
      alert("Please select at least one inversion.");
      return;
    }

    // Save and navigate
    localStorage.setItem("chord-trainer-settings", JSON.stringify(settings));
    setLocation("/training");
  };

  const toggleChordType = (type: ChordType) => {
    setSettings(prev => {
      const exists = prev.chordTypes.includes(type);
      return {
        ...prev,
        chordTypes: exists 
          ? prev.chordTypes.filter(t => t !== type)
          : [...prev.chordTypes, type]
      };
    });
  };

  const toggleRoot = (note: string) => {
    setSettings(prev => {
      const exists = prev.selectedRoots.includes(note);
      return {
        ...prev,
        selectedRoots: exists 
          ? prev.selectedRoots.filter(n => n !== note)
          : [...prev.selectedRoots, note]
      };
    });
  };

  const toggleInversion = (id: string) => {
    setSettings(prev => {
      const exists = prev.inversions.includes(id);
      return {
        ...prev,
        inversions: exists
          ? prev.inversions.filter(inv => inv !== id)
          : [...prev.inversions, id]
      };
    });
  };

  const selectAllRoots = () => {
    setSettings(prev => ({ ...prev, selectedRoots: NOTES.map(n => n.note) }));
  };
  
  const clearRoots = () => {
    setSettings(prev => ({ ...prev, selectedRoots: [] }));
  };

  const PRESETS = [
    { 
      id: 1, 
      label: "Group 1: C F G Maj + D E A Min",
      roots: ["C", "F", "G", "D", "E", "A"],
      major: ["C", "F", "G"],
      minor: ["D", "E", "A"]
    },
    { 
      id: 2, 
      label: "Group 2: D E A Maj + C F G Min",
      roots: ["D", "E", "A", "C", "F", "G"],
      major: ["D", "E", "A"],
      minor: ["C", "F", "G"]
    },
    { 
      id: 3, 
      label: "Group 3: C#/Db Eb G#/Ab Maj",
      roots: ["C#", "D#", "G#"],
      major: ["C#", "D#", "G#"],
      minor: []
    },
    { 
      id: 4, 
      label: "Group 4: C#/Db Eb G#/Ab Min",
      roots: ["C#", "D#", "G#"],
      major: [],
      minor: ["C#", "D#", "G#"]
    },
    { 
      id: 5, 
      label: "Group 5: Gb B Bb Maj + F# B Bb Min",
      roots: ["F#", "B", "A#"],
      major: ["F#", "B", "A#"],
      minor: ["F#", "B", "A#"]
    }
  ];

  const [selectedPresets, setSelectedPresets] = useState<number[]>([]);

  // Automatically apply presets when they change
  useEffect(() => {
    const allRoots = new Set<string>();
    let hasMajor = false;
    let hasMinor = false;
    let hasPresets = false;

    selectedPresets.forEach(pid => {
      const preset = PRESETS.find(p => p.id === pid);
      if (preset) {
        hasPresets = true;
        preset.roots.forEach(r => allRoots.add(r));
        if (preset.major.length > 0) hasMajor = true;
        if (preset.minor.length > 0) hasMinor = true;
      }
    });

    if (hasPresets) {
      const types: ChordType[] = [];
      if (hasMajor) types.push('Major');
      if (hasMinor) types.push('Minor');

      setSettings(prev => ({
        ...prev,
        selectedRoots: Array.from(allRoots),
        chordTypes: types
      }));
    }
  }, [selectedPresets]);

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-6 pb-32 overflow-y-auto overflow-x-hidden">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <header className="text-center space-y-2 relative">
          <button
            onClick={() => setLocation("/stats")}
            className="absolute right-0 top-0 p-2 rounded-full bg-secondary/50 hover:bg-secondary transition-colors"
            data-testid="button-stats"
            title="View Stats"
          >
            <BarChart3 className="w-5 h-5" />
          </button>
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center justify-center p-3 rounded-full bg-primary/10 mb-2"
          >
            <Music2 className="w-8 h-8 text-primary" />
          </motion.div>
          <h1 className="text-3xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
            Chord Reflex
          </h1>
          <p className="text-muted-foreground text-sm max-w-lg mx-auto">
            Configure your training session. Master your voicings with timed drills.
          </p>
        </header>

        {/* Main Config Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          
          {/* Left Column: Notes & Types */}
          <div className="space-y-4">
            <section className="glass-panel p-4 rounded-2xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Music2 className="w-4 h-4 text-primary" /> Root Notes
                </h3>
                <div className="flex gap-2 text-xs font-medium">
                  <button onClick={selectAllRoots} className="px-3 py-1 hover:bg-white/10 rounded-full transition-colors">All</button>
                  <button onClick={clearRoots} className="px-3 py-1 hover:bg-white/10 rounded-full transition-colors">None</button>
                </div>
              </div>
              
              <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-4 gap-2">
                {NOTES.map((n) => (
                  <label 
                    key={n.note}
                    className={cn(
                      "flex flex-col items-center justify-center p-2 rounded-lg border-2 cursor-pointer transition-all duration-200",
                      settings.selectedRoots.includes(n.note)
                        ? "border-primary bg-primary/10 text-primary-foreground"
                        : "border-transparent bg-secondary hover:bg-secondary/80 text-muted-foreground"
                    )}
                  >
                    <input 
                      type="checkbox" 
                      className="hidden" 
                      checked={settings.selectedRoots.includes(n.note)}
                      onChange={() => toggleRoot(n.note)}
                    />
                    <span className="font-bold font-display text-sm">{n.note}</span>
                  </label>
                ))}
              </div>
            </section>

            <section className="glass-panel p-4 rounded-2xl">
               <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-primary" /> Chord Qualities
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {CHORD_TYPES.map((type) => (
                  <label 
                    key={type}
                    className={cn(
                      "flex items-center gap-2 p-3 rounded-xl bg-secondary/50 cursor-pointer hover:bg-secondary transition-colors",
                      settings.chordTypes.includes(type) && "bg-primary/10 border-primary"
                    )}
                  >
                    <MusicCheckbox 
                      checked={settings.chordTypes.includes(type)} 
                      onCheckedChange={() => toggleChordType(type)} 
                    />
                    <span className="font-semibold text-xs">{type}</span>
                  </label>
                ))}
              </div>
            </section>
          </div>

          {/* Right Column: Inversions & Settings */}
          <div className="space-y-4">
            <section className="glass-panel p-4 rounded-2xl">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-primary" /> Inversions
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {INVERSIONS.map((inv) => (
                  <label 
                    key={inv.id}
                    className={cn(
                      "flex items-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all duration-200",
                      settings.inversions.includes(inv.id)
                        ? "border-primary bg-primary/5 text-foreground"
                        : "border-transparent bg-secondary/50 text-muted-foreground hover:bg-secondary"
                    )}
                  >
                    <input 
                      type="checkbox" 
                      className="hidden" 
                      checked={settings.inversions.includes(inv.id)}
                      onChange={() => toggleInversion(inv.id)}
                    />
                    <div className={cn(
                      "w-3 h-3 rounded-full border-2 flex items-center justify-center",
                      settings.inversions.includes(inv.id) ? "border-primary bg-primary" : "border-muted-foreground"
                    )}>
                       {settings.inversions.includes(inv.id) && <CheckCircle2 className="w-2 h-2 text-black" />}
                    </div>
                    <span className="font-semibold text-xs">{inv.label}</span>
                  </label>
                ))}
              </div>
            </section>

            <section className="glass-panel p-4 rounded-2xl space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-sm flex items-center gap-2">
                    <Hash className="w-3 h-3 text-primary" /> Question Count
                  </label>
                  <span className="text-primary font-mono bg-primary/10 px-2 py-0.5 rounded text-xs">{settings.questionCount}</span>
                </div>
                <MusicSlider 
                  value={[settings.questionCount]} 
                  max={100} 
                  min={5} 
                  step={5} 
                  onValueChange={([val]) => setSettings(s => ({ ...s, questionCount: val }))} 
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-sm flex items-center gap-2">
                    <Clock className="w-3 h-3 text-primary" /> Timer Duration
                  </label>
                  <span className="text-primary font-mono bg-primary/10 px-2 py-0.5 rounded text-xs">
                    {settings.isManualSkip ? "Manual" : `${settings.durationSeconds}s`}
                  </span>
                </div>
                <MusicSlider 
                  disabled={settings.isManualSkip}
                  value={[settings.durationSeconds]} 
                  max={30} 
                  min={1} 
                  step={1} 
                  className={settings.isManualSkip ? "opacity-50 grayscale" : ""}
                  onValueChange={([val]) => setSettings(s => ({ ...s, durationSeconds: val }))} 
                />
              </div>

               <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-sm flex items-center gap-2">
                    <Music2 className="w-3 h-3 text-primary" /> Chords per Question
                  </label>
                  <span className="text-primary font-mono bg-primary/10 px-2 py-0.5 rounded text-xs">
                    {settings.chordCount}
                  </span>
                </div>
                <div className="flex gap-2">
                  {[1, 2, 3].map(num => (
                    <button
                      key={num}
                      onClick={() => setSettings(s => ({ ...s, chordCount: num }))}
                      className={cn(
                        "flex-1 py-1 rounded-lg font-bold text-sm transition-all",
                        settings.chordCount === num 
                          ? "bg-primary text-primary-foreground" 
                          : "bg-secondary hover:bg-secondary/80 text-muted-foreground"
                      )}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                <span className="font-semibold text-xs">Manual Advance Only</span>
                <MusicSwitch 
                  checked={settings.isManualSkip}
                  onCheckedChange={(checked) => setSettings(s => ({ ...s, isManualSkip: checked }))}
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-white/5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-sm flex items-center gap-2">
                    <X className="w-3 h-3 text-destructive" /> Skip on Mistakes
                  </label>
                  <span className="text-destructive font-mono bg-destructive/10 px-2 py-0.5 rounded text-xs">
                    {settings.skipOnMistakes === 0 ? "Off" : `${settings.skipOnMistakes} ${settings.skipOnMistakes === 1 ? "mistake" : "mistakes"}`}
                  </span>
                </div>
                <MusicSlider 
                  value={[settings.skipOnMistakes || 0]} 
                  max={5} 
                  min={0} 
                  step={1} 
                  onValueChange={([val]) => setSettings(s => ({ ...s, skipOnMistakes: val }))} 
                />
              </div>
            </section>
          </div>
        </div>

        {/* Presets Section */}
        <section className="glass-panel p-4 rounded-2xl">
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-primary" /> Training Presets
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
            {PRESETS.map(preset => (
              <label key={preset.id} className="flex items-center gap-2 p-2 rounded-xl bg-secondary/30 hover:bg-secondary/50 cursor-pointer transition-colors">
                <MusicCheckbox 
                  checked={selectedPresets.includes(preset.id)}
                  onCheckedChange={(checked) => {
                    setSelectedPresets(prev => 
                      checked ? [...prev, preset.id] : prev.filter(id => id !== preset.id)
                    );
                  }}
                />
                <span className="text-xs font-medium">{preset.label}</span>
              </label>
            ))}
          </div>
        </section>

        {/* Start Button */}
        <div className="pt-8 pb-12 flex justify-center">
          <button
            onClick={handleStart}
            className="group relative inline-flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground text-xl font-bold rounded-full shadow-xl shadow-primary/30 hover:shadow-2xl hover:shadow-primary/50 hover:-translate-y-1 transition-all duration-300"
          >
            <span className="relative z-10">Start Training</span>
            <Play className="w-6 h-6 fill-current relative z-10" />
            <div className="absolute inset-0 rounded-full bg-white/20 blur-lg group-hover:blur-xl transition-all opacity-0 group-hover:opacity-100" />
          </button>
        </div>
      </div>
    </div>
  );
}
