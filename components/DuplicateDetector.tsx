import ThreeDCard from './ThreeDCard';

export interface DuplicateMatch {
  candidateId: string;
  matchedHistoryId: string;
  similarityScore: number;
}

interface DuplicateDetectorProps {
  match: DuplicateMatch | null;
  onProceed: () => void;
  onSkip: () => void;
  darkMode?: boolean;
}

const DuplicateDetector: React.FC<DuplicateDetectorProps> = ({ match, onProceed, onSkip, darkMode = false }) => {
  if (!match) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-md z-[100] flex items-center justify-center p-4">
      <ThreeDCard className="max-w-md w-full">
        <div className={`p-10 rounded-3xl shadow-2xl animate-fadeIn glass-panel border border-white/20 ${darkMode ? 'border-slate-700/50' : 'border-white/50'}`}>
          <div className="w-20 h-20 bg-gradient-to-br from-amber-500/20 to-orange-500/20 rounded-2xl flex items-center justify-center mb-8 mx-auto shadow-lg border border-amber-500/20">
            <i className="fas fa-copy text-amber-500 text-4xl"></i>
          </div>
          <h3 className={`text-2xl font-black text-center mb-3 tracking-tight ${darkMode ? 'text-white' : 'text-slate-800'}`}>Duplicate Detected</h3>
          <p className={`text-sm text-center mb-8 leading-relaxed font-medium ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            Cognitive analysis detected a <strong>{(match.similarityScore * 100).toFixed(1)}% match</strong> with a prior intelligence record.
          </p>
          <div className="flex items-center justify-between p-5 rounded-2xl mb-8 bg-black/5 dark:bg-white/5 border border-white/10 shadow-inner">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-black uppercase text-slate-400">Incoming</span>
              <span className="text-xs font-bold text-cyan-500 truncate max-w-[100px]">#{match.candidateId}</span>
            </div>
            <i className="fas fa-arrows-left-right text-slate-300"></i>
            <div className="flex flex-col gap-1 items-end">
              <span className="text-[10px] font-black uppercase text-slate-400">Archived</span>
              <span className="text-xs font-bold text-emerald-500 truncate max-w-[100px]">#{match.matchedHistoryId}</span>
            </div>
          </div>
          <div className="flex gap-4">
            <button onClick={onSkip} className={`flex-1 py-4 rounded-xl font-bold text-sm border transition-all active:scale-95 ${darkMode ? 'border-slate-700 text-slate-300 hover:bg-slate-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              Discard
            </button>
            <button onClick={onProceed} className="flex-1 py-4 rounded-xl font-bold text-sm bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 text-white hover:from-cyan-600 hover:via-purple-600 hover:to-pink-600 shadow-xl shadow-purple-200 transition-all active:scale-95">
              Proceed Anyway
            </button>
          </div>
        </div>
      </ThreeDCard>
    </div>
  );
};

export default DuplicateDetector;
