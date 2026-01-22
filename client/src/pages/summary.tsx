import React, { useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useCreateSession } from "@/hooks/use-sessions";
import { Home, RefreshCw, Trophy } from "lucide-react";

export default function Summary() {
  const [, setLocation] = useLocation();
  const createSession = useCreateSession();

  // Retrieve stats from storage
  const settingsStr = localStorage.getItem("chord-trainer-settings");
  const lastSessionStr = localStorage.getItem("chord-trainer-last-session");
  const lastSession = lastSessionStr ? JSON.parse(lastSessionStr) : null;
  
  useEffect(() => {
    if (settingsStr) {
      const settings = JSON.parse(settingsStr);
      // Save session to backend
      createSession.mutate({
        totalQuestions: settings.questionCount,
        durationSeconds: lastSession?.time || (settings.isManualSkip ? null : settings.durationSeconds),
        isManualSkip: settings.isManualSkip,
        chordCount: settings.chordCount || 1,
      });
    }
  }, []); // Run once on mount

  if (!settingsStr) return null;
  const settings = JSON.parse(settingsStr);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-xl w-full text-center space-y-10"
      >
        <div className="inline-flex items-center justify-center p-6 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 shadow-2xl shadow-orange-500/20 mb-4">
          <Trophy className="w-16 h-16 text-white" />
        </div>

        <div className="space-y-2">
          <h1 className="text-5xl font-bold font-display bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
            Session Complete!
          </h1>
          <p className="text-xl text-muted-foreground">
            {lastSession?.accuracy >= 90 ? "Excellent accuracy!" : "Great work staying on rhythm."}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-card/50 border border-white/5 p-4 rounded-2xl">
            <div className="text-muted-foreground text-[10px] uppercase tracking-wider mb-1">Time</div>
            <div className="text-2xl font-bold font-display">{lastSession ? formatTime(lastSession.time) : "--"}</div>
          </div>
          <div className="bg-card/50 border border-white/5 p-4 rounded-2xl">
            <div className="text-muted-foreground text-[10px] uppercase tracking-wider mb-1">Accuracy</div>
            <div className="text-2xl font-bold font-display text-primary">{lastSession ? `${lastSession.accuracy}%` : "--"}</div>
          </div>
          <div className="bg-card/50 border border-white/5 p-4 rounded-2xl">
            <div className="text-muted-foreground text-[10px] uppercase tracking-wider mb-1">Chords</div>
            <div className="text-2xl font-bold font-display">{lastSession ? lastSession.totalChords : settings.questionCount}</div>
          </div>
          <div className="bg-card/50 border border-white/5 p-4 rounded-2xl">
            <div className="text-muted-foreground text-[10px] uppercase tracking-wider mb-1">Mistakes</div>
            <div className="text-2xl font-bold font-display text-destructive">{lastSession ? lastSession.mistakes : "0"}</div>
          </div>
        </div>

        <div className="flex flex-col gap-4 pt-8">
          <button 
            onClick={() => setLocation("/training")}
            className="w-full py-4 bg-primary text-primary-foreground font-bold rounded-xl text-lg hover:bg-primary/90 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-5 h-5" />
            Go Again
          </button>
          
          <button 
            onClick={() => setLocation("/")}
            className="w-full py-4 bg-secondary text-secondary-foreground font-bold rounded-xl text-lg hover:bg-secondary/80 hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
          >
            <Home className="w-5 h-5" />
            Back to Menu
          </button>
        </div>
      </motion.div>
    </div>
  );
}
