import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { 
  ArrowLeft, 
  TrendingUp, 
  Target, 
  Clock, 
  Download, 
  Upload, 
  Trash2,
  BarChart3
} from "lucide-react";
import { 
  getWeakChords, 
  getRecentSessions, 
  getTotalStats, 
  exportStats, 
  importStats, 
  resetStats,
  type WeakChord 
} from "@/lib/stats-storage";
import { cn } from "@/lib/utils";

export default function Stats() {
  const [, setLocation] = useLocation();
  const [refreshKey, setRefreshKey] = useState(0);
  
  const totalStats = getTotalStats();
  const recentSessions = getRecentSessions(20);
  const weakChords = getWeakChords(3);

  const handleExport = () => {
    const data = exportStats();
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chord-reflex-stats-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const text = await file.text();
        if (importStats(text)) {
          setRefreshKey(prev => prev + 1);
          alert("Stats imported successfully!");
        } else {
          alert("Failed to import stats. Invalid file format.");
        }
      }
    };
    input.click();
  };

  const handleReset = () => {
    if (confirm("Are you sure you want to reset all stats? This cannot be undone.")) {
      resetStats();
      setRefreshKey(prev => prev + 1);
    }
  };

  const maxAccuracy = Math.max(...recentSessions.map(s => s.accuracy), 100);
  const graphHeight = 150;

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-6 overflow-y-auto" key={refreshKey}>
      <div className="max-w-4xl mx-auto space-y-6">
        
        <header className="flex items-center gap-4">
          <button 
            onClick={() => setLocation("/")}
            className="p-2 rounded-full bg-secondary/50 hover:bg-secondary transition-colors"
            data-testid="button-back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold">Your Progress</h1>
            <p className="text-muted-foreground text-sm">Track your improvement over time</p>
          </div>
        </header>

        <div className="grid grid-cols-3 gap-4">
          <div className="bg-card/50 border border-white/5 p-4 rounded-2xl text-center">
            <Target className="w-6 h-6 mx-auto mb-2 text-primary" />
            <div className="text-2xl font-bold">{totalStats.overallAccuracy}%</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Overall Accuracy</div>
          </div>
          <div className="bg-card/50 border border-white/5 p-4 rounded-2xl text-center">
            <BarChart3 className="w-6 h-6 mx-auto mb-2 text-primary" />
            <div className="text-2xl font-bold">{totalStats.totalAttempts}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Total Attempts</div>
          </div>
          <div className="bg-card/50 border border-white/5 p-4 rounded-2xl text-center">
            <Clock className="w-6 h-6 mx-auto mb-2 text-primary" />
            <div className="text-2xl font-bold">{recentSessions.length}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Sessions</div>
          </div>
        </div>

        {recentSessions.length > 1 && (
          <section className="bg-card/30 border border-white/5 p-4 rounded-2xl">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Accuracy Over Time
            </h2>
            <div className="relative" style={{ height: graphHeight + 40 }}>
              <div className="absolute left-0 top-0 bottom-8 w-8 flex flex-col justify-between text-xs text-muted-foreground">
                <span>100%</span>
                <span>50%</span>
                <span>0%</span>
              </div>
              <div className="absolute left-10 right-0 top-0 bottom-8 flex items-end gap-1">
                {recentSessions.map((session, idx) => {
                  const height = (session.accuracy / 100) * graphHeight;
                  return (
                    <motion.div
                      key={idx}
                      initial={{ height: 0 }}
                      animate={{ height }}
                      transition={{ delay: idx * 0.05, duration: 0.3 }}
                      className={cn(
                        "flex-1 rounded-t-sm min-w-[8px] max-w-[40px]",
                        session.accuracy >= 80 ? "bg-green-500" :
                        session.accuracy >= 60 ? "bg-yellow-500" : "bg-red-500"
                      )}
                      title={`${session.accuracy}% - ${new Date(session.date).toLocaleDateString()}`}
                    />
                  );
                })}
              </div>
              <div className="absolute left-10 right-0 bottom-0 text-xs text-muted-foreground text-center">
                Recent Sessions
              </div>
            </div>
          </section>
        )}

        {weakChords.length > 0 && (
          <section className="bg-card/30 border border-white/5 p-4 rounded-2xl">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-destructive" />
              Chords to Practice
            </h2>
            <div className="space-y-2">
              {weakChords.slice(0, 10).map((chord, idx) => (
                <div 
                  key={idx}
                  className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold">{chord.root}</span>
                    <span className="text-sm text-muted-foreground">{chord.type}</span>
                    <span className="text-xs bg-white/10 px-2 py-0.5 rounded">{chord.inversion}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-muted-foreground">{chord.attempts} attempts</span>
                    <span className={cn(
                      "text-sm font-bold",
                      chord.accuracy >= 80 ? "text-green-400" :
                      chord.accuracy >= 60 ? "text-yellow-400" : "text-red-400"
                    )}>
                      {chord.accuracy}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
            
            {weakChords.filter(c => c.accuracy < 70).length > 0 && (
              <button
                onClick={() => {
                  const weakRoots = Array.from(new Set(weakChords.filter(c => c.accuracy < 70).map(c => c.root)));
                  const weakTypes = Array.from(new Set(weakChords.filter(c => c.accuracy < 70).map(c => c.type)));
                  const weakInversions = Array.from(new Set(weakChords.filter(c => c.accuracy < 70).map(c => c.inversion)));
                  
                  const settings = {
                    selectedRoots: weakRoots,
                    chordTypes: weakTypes,
                    inversions: weakInversions,
                    questionCount: 20,
                    durationSeconds: 5,
                    isManualSkip: true,
                    chordCount: 1
                  };
                  localStorage.setItem("chord-trainer-settings", JSON.stringify(settings));
                  setLocation("/training");
                }}
                className="w-full mt-4 py-3 bg-primary text-primary-foreground font-bold rounded-xl hover:bg-primary/90 transition-colors"
                data-testid="button-train-weak"
              >
                Train Weak Chords
              </button>
            )}
          </section>
        )}

        {recentSessions.length === 0 && weakChords.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p className="text-lg">No stats yet!</p>
            <p className="text-sm">Complete a few training sessions to see your progress.</p>
          </div>
        )}

        <section className="flex flex-wrap gap-3 pt-4">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-xl text-sm font-medium transition-colors"
            data-testid="button-export"
          >
            <Download className="w-4 h-4" />
            Export Data
          </button>
          <button
            onClick={handleImport}
            className="flex items-center gap-2 px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-xl text-sm font-medium transition-colors"
            data-testid="button-import"
          >
            <Upload className="w-4 h-4" />
            Import Data
          </button>
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 bg-destructive/20 hover:bg-destructive/30 text-destructive rounded-xl text-sm font-medium transition-colors"
            data-testid="button-reset"
          >
            <Trash2 className="w-4 h-4" />
            Reset Stats
          </button>
        </section>

        <div className="pb-8">
          <button
            onClick={() => setLocation("/")}
            className="w-full py-3 bg-secondary hover:bg-secondary/80 font-bold rounded-xl transition-colors"
            data-testid="button-back-home"
          >
            Back to Menu
          </button>
        </div>
      </div>
    </div>
  );
}
