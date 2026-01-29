import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, X, SkipForward, ArrowRight, Keyboard, Music } from "lucide-react";
import { generateQuestion, checkChord, identifyChord, type TrainingSettings, type ChordQuestion } from "@/lib/music-logic";
import { recordAttempt, recordSession } from "@/lib/stats-storage";

function isSameQuestion(q1: ChordQuestion[], q2: ChordQuestion[]) {
  if (q1.length !== q2.length) return false;
  return q1.every((chord, i) => 
    chord.root === q2[i].root && 
    chord.type === q2[i].type && 
    chord.inversion === q2[i].inversion
  );
}
import { cn } from "@/lib/utils";
import confetti from "canvas-confetti";

export default function Training() {
  const [location, setLocation] = useLocation();
  
  // State
  const [settings, setSettings] = useState<TrainingSettings | null>(null);
  const [questions, setQuestions] = useState<ChordQuestion[][]>([]); 
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [activeNotes, setActiveNotes] = useState<Set<number>>(new Set());
  const [midiSupported, setMidiSupported] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [currentChordIndex, setCurrentChordIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [mistakesPerChord, setMistakesPerChord] = useState(0);
  const [totalChordsPlayed, setTotalChordsPlayed] = useState(0);
  const [mistakeRecordedForChord, setMistakeRecordedForChord] = useState(false);
  
  // Refs for timer
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const sessionStartTimeRef = useRef<number>(Date.now());
  const activeNotesRef = useRef<Set<number>>(new Set());

  // Load settings on mount
  useEffect(() => {
    sessionStartTimeRef.current = Date.now();
    const saved = localStorage.getItem("chord-trainer-settings");
    if (!saved) {
      setLocation("/");
      return;
    }
    const parsed: TrainingSettings = JSON.parse(saved);
    setSettings(parsed);
    
    const newQuestions: ChordQuestion[][] = [];
    let lastQuestion: ChordQuestion[] | null = null;
    
    for (let i = 0; i < parsed.questionCount; i++) {
      let nextQ = generateQuestion(parsed);
      
      // Prevent consecutive identical questions
      if (lastQuestion) {
        let attempts = 0;
        while (attempts < 10 && isSameQuestion(nextQ, lastQuestion)) {
          nextQ = generateQuestion(parsed);
          attempts++;
        }
      }
      
      newQuestions.push(nextQ);
      lastQuestion = nextQ;
    }
    setQuestions(newQuestions);
    setTimeLeft(parsed.durationSeconds * 1000);

    // Setup MIDI
    if (navigator.requestMIDIAccess) {
      navigator.requestMIDIAccess().then(access => {
        setMidiSupported(true);
        const onMidiMessage = (message: any) => {
          const [status, note, velocity] = message.data;
          const type = status & 0xf0;
          
          if (type === 144 && velocity > 0) { // Note ON
            activeNotesRef.current.add(note);
          } else if (type === 128 || (type === 144 && velocity === 0)) { // Note OFF
            activeNotesRef.current.delete(note);
          }
          setActiveNotes(new Set(activeNotesRef.current));
        };

        access.inputs.forEach(input => {
          input.onmidimessage = onMidiMessage;
        });
      });
    }
  }, [setLocation]);

  // Check for correct chord
  useEffect(() => {
    if (!questions[currentIndex]) return;
    
    const currentQ = questions[currentIndex];
    const chord = currentQ[currentChordIndex];
    const targetMidi = chord.midiNotes;
    
    if (activeNotes.size >= targetMidi.length) {
      const correct = checkChord(Array.from(activeNotes), targetMidi);
      if (correct && !isCorrect) {
        setIsCorrect(true);
        setTotalChordsPlayed(prev => prev + 1);
        setMistakeRecordedForChord(false);
        
        recordAttempt({
          root: chord.root,
          type: chord.type,
          inversion: chord.inversion,
          correct: true,
          timestamp: Date.now()
        });
        
        setTimeout(() => {
          if (currentChordIndex < currentQ.length - 1) {
            setCurrentChordIndex(prev => prev + 1);
            setMistakesPerChord(0);
            setIsCorrect(false);
            setMistakeRecordedForChord(false);
          } else {
            handleNext();
            setMistakesPerChord(0);
            setIsCorrect(false);
            setMistakeRecordedForChord(false);
          }
        }, 500);
      } else if (!correct && !isCorrect && !mistakeRecordedForChord) {
        setMistakes(prev => prev + 1);
        const newMistakesPerChord = mistakesPerChord + 1;
        setMistakesPerChord(newMistakesPerChord);
        setMistakeRecordedForChord(true);
        
        recordAttempt({
          root: chord.root,
          type: chord.type,
          inversion: chord.inversion,
          correct: false,
          timestamp: Date.now()
        });

        // Auto-skip logic
        if (settings?.skipOnMistakes && settings.skipOnMistakes > 0 && newMistakesPerChord >= settings.skipOnMistakes) {
          setTimeout(() => {
            if (currentChordIndex < currentQ.length - 1) {
              setCurrentChordIndex(prev => prev + 1);
              setMistakesPerChord(0);
              setMistakeRecordedForChord(false);
            } else {
              handleNext();
              setMistakesPerChord(0);
              setMistakeRecordedForChord(false);
            }
          }, 800);
        }
      }
    }
  }, [activeNotes, currentIndex, questions, currentChordIndex, mistakeRecordedForChord]);

  // Timer logic
  useEffect(() => {
    if (!settings || isPaused || settings.isManualSkip) return;

    const tick = () => {
      const elapsed = Date.now() - startTimeRef.current;
      const remaining = (settings.durationSeconds * 1000) - elapsed;
      
      if (remaining <= 0) {
        handleNext();
      } else {
        setTimeLeft(remaining);
        timerRef.current = requestAnimationFrame(tick) as any;
      }
    };

    startTimeRef.current = Date.now() - ((settings.durationSeconds * 1000) - timeLeft);
    timerRef.current = requestAnimationFrame(tick) as any;

    return () => {
      if (timerRef.current) cancelAnimationFrame(timerRef.current as any);
    };
  }, [currentIndex, isPaused, settings]);


  const handleNext = () => {
    if (!settings) return;

    if (currentIndex >= settings.questionCount - 1) {
      finishSession();
    } else {
      setCurrentIndex(prev => prev + 1);
      setCurrentChordIndex(0);
      setTimeLeft(settings.durationSeconds * 1000);
      startTimeRef.current = Date.now();
      setIsCorrect(false);
    }
  };

  const finishSession = () => {
    const sessionTime = Math.floor((Date.now() - sessionStartTimeRef.current) / 1000);
    const totalPossibleChords = questions.reduce((acc, q) => acc + q.length, 0);
    const totalAttempts = totalPossibleChords + mistakes;
    const accuracy = totalAttempts > 0 ? Math.max(0, Math.round((totalPossibleChords / totalAttempts) * 100)) : 100;
    
    // Store stats for summary page
    localStorage.setItem("chord-trainer-last-session", JSON.stringify({
      time: sessionTime,
      mistakes: mistakes,
      totalChords: totalPossibleChords,
      accuracy: accuracy
    }));

    // Record session to persistent stats
    recordSession({
      date: Date.now(),
      totalChords: totalAttempts,
      correctChords: totalPossibleChords,
      accuracy: accuracy,
      timeSeconds: sessionTime
    });

    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#8b5cf6', '#ffffff', '#22d3ee']
    });
    
    // Pass stats to summary
    // In a real app we might store this in context or db now, but here we'll pass via storage or just recalculate
    setLocation("/summary");
  };

  const togglePause = () => {
    setIsPaused(prev => {
      if (!prev) {
        // Pausing
        if (timerRef.current) cancelAnimationFrame(timerRef.current as any);
      } else {
        // Resuming
        startTimeRef.current = Date.now() - ((settings!.durationSeconds * 1000) - timeLeft);
      }
      return !prev;
    });
  };

  const handleQuit = () => {
    if (confirm("Are you sure you want to quit? Progress will be lost.")) {
      setLocation("/");
    }
  };

  if (!settings || questions.length === 0) return null;

  const currentQ = questions[currentIndex];
  const prevQ = currentIndex > 0 ? questions[currentIndex - 1] : null;
  const progress = (currentIndex / settings.questionCount) * 100;
  const identifiedChord = identifyChord(Array.from(activeNotes));

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-between p-6 overflow-hidden relative">
      
      {/* Background ambient glow */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Bar */}
      <div className="w-full max-w-5xl flex items-center justify-between relative z-10">
        <button 
          onClick={handleQuit}
          className="p-3 rounded-full bg-secondary/50 hover:bg-destructive/20 hover:text-destructive transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
        
        <div className="flex flex-col items-center">
          <span className="text-muted-foreground font-mono text-sm tracking-wider uppercase">Question</span>
          <span className="text-2xl font-bold font-display">{currentIndex + 1} <span className="text-muted-foreground text-lg">/ {settings.questionCount}</span></span>
        </div>

        <button 
          onClick={togglePause}
          className="p-3 rounded-full bg-secondary/50 hover:bg-primary/20 hover:text-primary transition-colors"
        >
          {isPaused ? <Play className="w-6 h-6 fill-current" /> : <Pause className="w-6 h-6 fill-current" />}
        </button>

        {midiSupported && (
          <div className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-mono transition-all",
            activeNotes.size > 0 ? "border-primary text-primary bg-primary/10" : "border-white/10 text-muted-foreground"
          )}>
            <Keyboard className="w-4 h-4" />
            <span>{activeNotes.size > 0 ? "MIDI ACTIVE" : "MIDI READY"}</span>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-6xl relative z-10 py-10">
        
        {/* Previous Question Hint (fades out) */}
        <AnimatePresence mode="wait">
          {prevQ && (
            <motion.div
              key={`prev-${currentIndex}`}
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 0.4, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute top-[10%] text-2xl font-bold text-muted-foreground select-none pointer-events-none flex gap-8"
            >
              {prevQ.map((chord, idx) => (
                <span key={idx} className="flex gap-2">
                  {chord.displayNotes[0]} {chord.type} <span className="text-sm opacity-50">{chord.inversion}</span>
                </span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Current Question */}
        <AnimatePresence mode="popLayout">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, scale: 0.9, filter: "blur(10px)" }}
            animate={{ 
              opacity: 1, 
              scale: 1, 
              filter: "blur(0px)",
              color: isCorrect ? "rgb(34, 211, 238)" : "rgb(255, 255, 255)"
            }}
            exit={{ opacity: 0, scale: 1.1, filter: "blur(10px)" }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className={cn(
              "flex flex-wrap justify-center gap-8 md:gap-16 items-center text-center",
              isPaused && "opacity-20 blur-sm pointer-events-none"
            )}
          >
            {currentQ.map((chord, idx) => {
              const isActive = idx === currentChordIndex;
              const isPlayed = idx < currentChordIndex;
              
              return (
                <div key={idx} className={cn(
                  "flex flex-col items-center gap-2 transition-all duration-300",
                  !isActive && !isPlayed && "opacity-20 scale-90 blur-sm",
                  isPlayed && "opacity-40 grayscale"
                )}>
                   {/* Chord Name */}
                  <h2 className={cn(
                    "text-[4rem] md:text-[6rem] lg:text-[8rem] font-black leading-none tracking-tighter text-glow select-none transition-colors",
                    isActive && isCorrect ? "text-cyan-400" : "text-white"
                  )}>
                    {chord.displayNotes[0]}
                    <span className="text-[0.4em] tracking-normal ml-2 font-medium text-primary uppercase">
                      {chord.type}
                    </span>
                  </h2>
                  
                  {/* Inversion Badge */}
                  <div className={cn(
                    "px-4 py-1 rounded-full border text-lg md:text-xl font-medium transition-all",
                    isActive && isCorrect ? "bg-cyan-500/10 border-cyan-500 text-cyan-400" : "bg-white/5 border-white/10 text-muted-foreground"
                  )}>
                    {chord.inversion}
                  </div>
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>
        
        {/* Pause Overlay */}
        {isPaused && (
          <div className="absolute inset-0 flex items-center justify-center z-20">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-4xl font-bold bg-background/80 backdrop-blur-md px-8 py-4 rounded-2xl border border-white/10"
            >
              PAUSED
            </motion.div>
          </div>
        )}

      </div>

      {/* Footer / Controls */}
      <div className="w-full max-w-4xl space-y-8 relative z-10">
        
        {/* Progress Bar / Timer */}
        {!settings.isManualSkip && (
          <div className="relative h-3 bg-secondary rounded-full overflow-hidden w-full">
            <motion.div 
              className="absolute top-0 left-0 h-full bg-primary shadow-[0_0_15px_rgba(139,92,246,0.5)]"
              style={{ width: `${(timeLeft / (settings.durationSeconds * 1000)) * 100}%` }}
              transition={{ duration: 0 }} // Updated via frame loop, so disable CSS transition
            />
          </div>
        )}

        {/* Manual Controls */}
        <div className="flex flex-col items-center gap-6">
          {identifiedChord && !isCorrect && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 px-6 py-2 rounded-full bg-secondary/50 border border-white/10 text-muted-foreground font-medium animate-pulse"
            >
              <Music className="w-4 h-4" />
              <span>Playing: {identifiedChord}</span>
            </motion.div>
          )}

          <button
            onClick={handleNext}
            className="group flex items-center gap-2 px-8 py-3 bg-foreground text-background text-lg font-bold rounded-full hover:scale-105 active:scale-95 transition-all shadow-xl hover:shadow-2xl hover:shadow-white/20"
          >
            <span>Next Chord</span>
            {settings.isManualSkip ? <ArrowRight className="w-5 h-5" /> : <SkipForward className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
