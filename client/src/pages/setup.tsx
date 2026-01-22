import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { MusicCheckbox } from "@/components/ui/music-checkbox";
import { MusicSwitch } from "@/components/ui/music-switch";
import { MusicSlider } from "@/components/ui/music-slider";
import { NOTES, INVERSIONS, type TrainingSettings } from "@/lib/music-logic";
import { Play, Settings2, Music2, Clock, Hash, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Default settings
const DEFAULT_SETTINGS: TrainingSettings = {
  selectedRoots: NOTES.map(n => n.note),
  includeMajor: true,
  includeMinor: true,
  inversions: ['root'],
  questionCount: 20,
  durationSeconds: 5,
  isManualSkip: false,
  chordCount: 1,
};

export default function Setup() {
  const [, setLocation] = useLocation();
  
  // Local state for form
  const [settings, setSettings] = useState<TrainingSettings>(() => {
    // Try to load from localStorage
    const saved = localStorage.getItem("chord-trainer-settings");
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });

  const [uiScale, setUiScale] = useState(() => {
    const saved = localStorage.getItem("chord-trainer-ui-scale");
    return saved ? parseFloat(saved) : -1; // -1 indicates auto-scaling
  });

  const [autoScale, setAutoScale] = useState(1);

  useEffect(() => {
    const updateAutoScale = () => {
      // Base width of 1280px for scale 1
      const scale = Math.min(1.2, Math.max(0.6, window.innerWidth / 1280));
      setAutoScale(scale);
    };

    updateAutoScale();
    window.addEventListener('resize', updateAutoScale);
    return () => window.removeEventListener('resize', updateAutoScale);
  }, []);

  const effectiveScale = uiScale === -1 ? autoScale : uiScale;

  const handleUiScaleChange = (val: number) => {
    setUiScale(val);
    localStorage.setItem("chord-trainer-ui-scale", val.toString());
  };

  const toggleAutoScale = () => {
    const newValue = uiScale === -1 ? 1 : -1;
    setUiScale(newValue);
    localStorage.setItem("chord-trainer-ui-scale", newValue.toString());
  };

  const handleStart = () => {
    // Validate
    if (settings.selectedRoots.length === 0) {
      alert("Please select at least one root note.");
      return;
    }
    if (!settings.includeMajor && !settings.includeMinor) {
      alert("Please select at least Major or Minor.");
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

  const applyPresets = () => {
    if (selectedPresets.length === 0) return;

    const allRoots = new Set<string>();
    let hasMajor = false;
    let hasMinor = false;

    selectedPresets.forEach(pid => {
      const preset = PRESETS.find(p => p.id === pid);
      if (preset) {
        preset.roots.forEach(r => allRoots.add(r));
        if (preset.major.length > 0) hasMajor = true;
        if (preset.minor.length > 0) hasMinor = true;
      }
    });

    setSettings(prev => ({
      ...prev,
      selectedRoots: Array.from(allRoots),
      includeMajor: hasMajor,
      includeMinor: hasMinor
    }));
  };

  return (
    <div 
      className="min-h-screen bg-background text-foreground p-4 md:p-6 pb-32 overflow-y-auto overflow-x-hidden"
      style={{ fontSize: `${effectiveScale * 100}%` }}
    >
      <div 
        className="max-w-4xl mx-auto space-y-6" 
        style={{ 
          zoom: effectiveScale
        }}
      >
        
        {/* Header */}
        <header className="text-center space-y-2">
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
          <div className="flex flex-col items-center gap-2 max-w-xs mx-auto pt-2">
            <div className="flex items-center justify-between w-full text-xs font-medium">
              <span>UI Scale</span>
              <div className="flex items-center gap-2">
                {uiScale === -1 && <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded uppercase tracking-wider">Auto</span>}
                <span className="text-primary">{Math.round(effectiveScale * 100)}%</span>
              </div>
            </div>
            <MusicSlider 
              value={[effectiveScale]} 
              min={0.5} 
              max={1.5} 
              step={0.05} 
              onValueChange={([val]) => handleUiScaleChange(val)}
            />
            <button 
              onClick={toggleAutoScale}
              className={cn(
                "text-[10px] uppercase tracking-widest font-bold px-3 py-1 rounded-full transition-all",
                uiScale === -1 ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:bg-secondary/80"
              )}
            >
              {uiScale === -1 ? "Disable Auto-Scale" : "Enable Auto-Scale"}
            </button>
          </div>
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
              <div className="flex gap-3">
                <label className="flex-1 flex items-center gap-2 p-3 rounded-xl bg-secondary/50 cursor-pointer hover:bg-secondary transition-colors">
                  <MusicCheckbox 
                    checked={settings.includeMajor} 
                    onCheckedChange={(checked) => setSettings(s => ({ ...s, includeMajor: checked === true }))} 
                  />
                  <span className="font-semibold text-sm">Major</span>
                </label>
                <label className="flex-1 flex items-center gap-2 p-3 rounded-xl bg-secondary/50 cursor-pointer hover:bg-secondary transition-colors">
                  <MusicCheckbox 
                    checked={settings.includeMinor} 
                    onCheckedChange={(checked) => setSettings(s => ({ ...s, includeMinor: checked === true }))} 
                  />
                  <span className="font-semibold text-sm">Minor</span>
                </label>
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
          <button 
            onClick={applyPresets}
            disabled={selectedPresets.length === 0}
            className="w-full py-2 bg-secondary hover:bg-secondary/80 disabled:opacity-50 rounded-xl font-bold text-sm transition-all"
          >
            Apply Presets
          </button>
        </section>

        {/* Start Button */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background to-transparent pointer-events-none flex justify-center">
          <button
            onClick={handleStart}
            className="pointer-events-auto group relative inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground text-lg font-bold rounded-full shadow-xl shadow-primary/30 hover:shadow-2xl hover:shadow-primary/50 hover:-translate-y-1 transition-all duration-300"
          >
            <span className="relative z-10">Start Training</span>
            <Play className="w-5 h-5 fill-current relative z-10" />
            <div className="absolute inset-0 rounded-full bg-white/20 blur-lg group-hover:blur-xl transition-all opacity-0 group-hover:opacity-100" />
          </button>
        </div>

      </div>
    </div>
  );
}
