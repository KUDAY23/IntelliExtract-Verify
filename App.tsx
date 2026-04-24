
import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import InputForm from './components/InputForm';
import ResultView from './components/ResultView';
import ComparisonView from './components/ComparisonView';
import Login from './components/Login';
import DuplicateDetector, { DuplicateMatch } from './components/DuplicateDetector';
import ToastContainer, { useToast } from './components/ToastNotification';
import { DataType, ProcessResult } from './types';
import { processSemiCategorizedData } from './services/geminiService';
import { motion, AnimatePresence } from 'framer-motion';

export const calculateSimilarity = (text1: string, text2: string) => {
  if (!text1 || !text2) return 0;
  const set1 = new Set(text1.toLowerCase().split(/\\W+/).filter(w => w.length > 2));
  const set2 = new Set(text2.toLowerCase().split(/\\W+/).filter(w => w.length > 2));
  if (set1.size === 0 || set2.size === 0) return 0;
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  return intersection.size / union.size;
};

interface QueueItem {
  id: string;
  text: string;
  type: DataType;
  file?: { data: string, mimeType: string, name: string };
  previewUrl?: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
}

const App: React.FC = () => {
  const [view, setView] = useState<'dashboard' | 'input' | 'result' | 'comparison'>('dashboard');
  const [history, setHistory] = useState<ProcessResult[]>([]);
  const [activeResult, setActiveResult] = useState<ProcessResult | null>(null);
  const [comparisonDocs, setComparisonDocs] = useState<ProcessResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [processingStage, setProcessingStage] = useState('');
  const [processingProgress, setProcessingProgress] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [duplicateMatch, setDuplicateMatch] = useState<{ match: DuplicateMatch, resolve: (proceed: boolean) => void } | null>(null);
  const { toasts, addToast, removeToast } = useToast();

  // Auth persistence
  useEffect(() => {
    const savedAuth = localStorage.getItem('intel_auth');
    if (savedAuth === 'true') setIsAuthenticated(true);
  }, []);

  const handleLogin = () => {
    setIsAuthenticated(true);
    localStorage.setItem('intel_auth', 'true');
    addToast('Successfully authenticated.', 'success');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.removeItem('intel_auth');
    addToast('Signed out successfully.', 'info');
  };

  // Dark mode persistence
  useEffect(() => {
    const savedTheme = localStorage.getItem('intel_darkmode');
    if (savedTheme === 'true') setDarkMode(true);
  }, []);

  useEffect(() => {
    localStorage.setItem('intel_darkmode', String(darkMode));
  }, [darkMode]);

  // History persistence
  useEffect(() => {
    const saved = localStorage.getItem('intel_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  useEffect(() => {
    // Strip fileData before saving to prevent QuotaExceededError in localStorage
    const safeHistory = history.map(h => ({ ...h, fileData: undefined }));
    localStorage.setItem('intel_history', JSON.stringify(safeHistory));
  }, [history]);

  const confirmDuplicate = (match: DuplicateMatch): Promise<boolean> => {
    return new Promise((resolve) => {
      setDuplicateMatch({ match, resolve });
    });
  };

  const checkDuplicate = (item: QueueItem): DuplicateMatch | null => {
    if (!history.length) return null;
    for (const h of history) {
      if (item.file && h.fileData && item.file.name === h.fileData.name && item.file.data === h.fileData.data) {
        return { candidateId: item.id, matchedHistoryId: h.id, similarityScore: 1.0 };
      } else if (item.text && h.rawText && item.text.length > 50) {
        const sim = calculateSimilarity(item.text, h.rawText);
        if (sim > 0.85) return { candidateId: item.id, matchedHistoryId: h.id, similarityScore: sim };
      }
    }
    return null;
  };

  const handleProcessBatch = async (items: QueueItem[]) => {
    setIsLoading(true);
    let successCount = 0;
    const CONCURRENCY_LIMIT = 3;

    try {
      // Split items into chunks of CONCURRENCY_LIMIT
      for (let i = 0; i < items.length; i += CONCURRENCY_LIMIT) {
        const chunk = items.slice(i, i + CONCURRENCY_LIMIT);
        setProcessingStage(`Processing batch ${Math.floor(i / CONCURRENCY_LIMIT) + 1} of ${Math.ceil(items.length / CONCURRENCY_LIMIT)}...`);
        
        // Execute sequentially inside the chunk to safely block on user input using confirmDuplicate
        for (let j = 0; j < chunk.length; j++) {
          const item = chunk[j];
          const dup = checkDuplicate(item);
          if (dup) {
            setProcessingStage('Duplicate detected. Waiting for user input...');
            const proceed = await confirmDuplicate(dup);
            setDuplicateMatch(null);
            if (!proceed) continue; // skip this item
            setProcessingStage(`Processing batch ${Math.floor(i / CONCURRENCY_LIMIT) + 1} of ${Math.ceil(items.length / CONCURRENCY_LIMIT)}...`);
          }

          try {
            const result = await processSemiCategorizedData(item.text, item.type, item.file);
            if (result) {
              setHistory(prev => [result, ...prev]);
              successCount++;
            }
          } catch (err) {
            console.error(`Error processing ${item.id}:`, err);
          }
          setProcessingProgress(((i + j + 1) / items.length) * 100);
        }
      }
      
      if (successCount > 0) {
        addToast(`Successfully processed ${successCount} item(s)!`, 'success');
        setView('dashboard');
      }
    } finally {
      setIsLoading(false);
      setProcessingStage('');
      setProcessingProgress(0);
    }
  };

  const handleSelectResult = (result: ProcessResult) => {
    setActiveResult(result);
    setView('result');
  };

  const handleCompareResult = (docs: ProcessResult[]) => {
    if (docs.length !== 2) return;
    setComparisonDocs(docs);
    setView('comparison');
  };

  const handleUpdateResult = (updatedResult: ProcessResult) => {
    setActiveResult(updatedResult);
    setHistory(prev => prev.map(item => item.id === updatedResult.id ? updatedResult : item));
    addToast('Entity corrections saved successfully!', 'success');
  };

  const handleDeleteResult = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
    addToast('Record deleted.', 'info');
  };

  const handleClearHistory = () => {
    setHistory([]);
    addToast('All history cleared.', 'info');
  };

  const dm = darkMode;

  if (!isAuthenticated) {
    return (
      <div className={dm ? 'dark' : ''}>
        <Login onLogin={handleLogin} darkMode={dm} />
        <ToastContainer toasts={toasts} onRemove={removeToast} />
        <button onClick={() => setDarkMode(!dm)} className={`fixed top-6 right-6 h-12 w-12 rounded-2xl flex items-center justify-center cursor-pointer transition-all shadow-xl backdrop-blur-xl z-[100] ${dm ? 'bg-slate-800/80 border border-slate-700 hover:border-indigo-400' : 'bg-white/80 border border-slate-200 hover:border-indigo-300'}`}>
          <i className={`fas ${dm ? 'fa-sun text-amber-400 scale-110' : 'fa-moon text-slate-500 scale-110'}`}></i>
        </button>
      </div>
    );
  }

  const pageVariants: any = {
    initial: { opacity: 0, scale: 0.98, y: 10 },
    animate: { 
      opacity: 1, 
      scale: 1, 
      y: 0, 
      transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } 
    },
    exit: { 
      opacity: 0, 
      scale: 1.02, 
      y: -10, 
      transition: { duration: 0.3 } 
    }
  };

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 ${dm ? 'bg-slate-950 text-white dark' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Navigation */}
      <nav className={`backdrop-blur-2xl border-b sticky top-0 z-[60] transition-all duration-500 ${dm ? 'bg-slate-900/60 border-slate-800' : 'bg-white/50 border-white/30'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setView('dashboard')}>
            <motion.div 
              whileHover={{ rotate: 90, scale: 1.1 }}
              className="w-12 h-12 bg-gradient-to-br from-cyan-500 via-purple-500 to-pink-500 rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-purple-500/30"
            >
              <i className="fas fa-microchip text-xl"></i>
            </motion.div>
            <div className="hidden sm:block">
              <span className={`font-black text-2xl tracking-tighter block leading-none font-outfit ${dm ? 'text-white' : 'text-slate-900'}`}>INTELLI<span className="bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">EXTRACT</span></span>
              <span className="text-[10px] font-black bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent uppercase tracking-[0.2em]">Cognitive Verification</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className={`hidden md:flex items-center gap-6 text-sm font-bold ${dm ? 'text-slate-400' : 'text-slate-500'}`}>
              <button onClick={() => setView('dashboard')} className={`transition-colors ${view === 'dashboard' ? 'bg-gradient-to-r from-cyan-500 to-purple-500 bg-clip-text text-transparent' : 'hover:text-purple-600'}`}>Dashboard</button>
              <button onClick={() => setView('input')} className={`transition-colors ${view === 'input' ? 'bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent' : 'hover:text-purple-600'}`}>Process Data</button>
            </div>
            
            {/* Dark Mode Toggle */}
            <button 
              onClick={() => setDarkMode(!dm)} 
              className={`h-10 w-10 rounded-full flex items-center justify-center cursor-pointer transition-all border ${dm ? 'bg-slate-700 border-slate-600 hover:border-cyan-400 hover:shadow-cyan-400/20 hover:shadow-lg' : 'bg-white/80 border-slate-200 hover:border-purple-400 hover:shadow-purple-300/20 hover:shadow-lg'}`}
              title={dm ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <i className={`fas ${dm ? 'fa-sun text-amber-400' : 'fa-moon text-purple-400'} transition-transform`}></i>
            </button>

            <button 
              onClick={handleLogout}
              className={`h-10 w-10 rounded-full flex items-center justify-center cursor-pointer transition-all border ${dm ? 'bg-slate-700 border-slate-600 hover:border-rose-400/50 hover:text-rose-400 hover:shadow-rose-400/20 hover:shadow-lg' : 'bg-white/80 border-slate-200 hover:border-rose-300 hover:text-rose-500 hover:shadow-rose-300/20 hover:shadow-lg'}`}
              title="Sign Out"
            >
              <i className={`fas fa-sign-out-alt ${dm ? 'text-slate-400' : 'text-slate-400'} group-hover:text-rose-500`}></i>
            </button>
          </div>
        </div>
      </nav>

      {/* Processing Progress Bar */}
      {isLoading && (
        <div className={`border-b ${dm ? 'bg-slate-800/80 border-slate-700' : 'bg-white/60 border-white/30'} backdrop-blur-xl px-6 py-4`}>
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center gap-4 mb-2">
              <div className="animate-spin">
                <i className="fas fa-gear bg-gradient-to-r from-cyan-500 to-purple-500 bg-clip-text text-transparent"></i>
              </div>
              <span className={`text-sm font-bold ${dm ? 'text-slate-300' : 'text-slate-700'}`}>{processingStage || 'Initializing...'}</span>
              <span className="text-xs font-bold bg-gradient-to-r from-cyan-500 to-pink-500 bg-clip-text text-transparent ml-auto">{Math.round(processingProgress)}%</span>
            </div>
            <div className={`w-full h-2.5 rounded-full overflow-hidden ${dm ? 'bg-slate-700' : 'bg-slate-100'}`}>
              <div 
                className="h-full bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 rounded-full transition-all duration-500 ease-out shadow-lg shadow-purple-500/30"
                style={{ width: `${processingProgress}%` }}
              />
            </div>
            <div className={`flex justify-between mt-2 text-[10px] font-bold uppercase tracking-widest ${dm ? 'text-slate-500' : 'text-slate-400'}`}>
              <span className="text-cyan-600">Extraction</span>
              <span className="text-purple-600">Verification</span>
              <span className="text-pink-600">Authenticity</span>
              <span className="text-amber-600">Complete</span>
            </div>
          </div>
        </div>
      )}

      <main className="flex-grow p-6 md:p-10 max-w-7xl mx-auto w-full relative z-10">
        <AnimatePresence mode="wait">
          {view === 'dashboard' && (
            <motion.div
              key="dashboard"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <Dashboard 
                history={history} 
                onSelect={handleSelectResult} 
                onNew={() => setView('input')}
                onDelete={handleDeleteResult}
                onClearAll={handleClearHistory}
                onCompare={handleCompareResult}
                darkMode={dm}
              />
            </motion.div>
          )}

          {view === 'input' && (
            <motion.div
              key="input"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="animate-fadeIn"
            >
              <button 
                onClick={() => setView('dashboard')}
                className={`mb-8 transition-colors flex items-center gap-3 font-black uppercase tracking-widest text-xs group ${dm ? 'text-slate-400 hover:text-cyan-400' : 'text-slate-500 hover:text-purple-600'}`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${dm ? 'bg-slate-800 group-hover:bg-cyan-500/20' : 'bg-white group-hover:bg-purple-50'}`}>
                  <i className="fas fa-chevron-left group-hover:-translate-x-1 transition-transform"></i>
                </div>
                Back to Pulse
              </button>
              <InputForm onProcessBatch={handleProcessBatch} isLoading={isLoading} />
            </motion.div>
          )}

          {view === 'result' && activeResult && (
            <motion.div
              key="result"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <ResultView 
                result={activeResult} 
                onBack={() => setView('dashboard')} 
                onUpdate={handleUpdateResult}
                darkMode={dm}
              />
            </motion.div>
          )}

          {view === 'comparison' && comparisonDocs.length === 2 && (
            <motion.div
              key="comparison"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <ComparisonView 
                results={comparisonDocs} 
                onBack={() => setView('dashboard')} 
                darkMode={dm} 
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <DuplicateDetector 
        match={duplicateMatch?.match || null} 
        darkMode={dm}
        onProceed={() => duplicateMatch?.resolve(true)}
        onSkip={() => duplicateMatch?.resolve(false)}
      />

      <footer className={`border-t py-10 mt-20 transition-colors duration-300 backdrop-blur-xl ${dm ? 'bg-slate-800/80 border-slate-700' : 'bg-white/50 border-white/30'}`}>
        <div className={`max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center text-xs ${dm ? 'text-slate-500' : 'text-slate-400'}`}>
          <div className="flex flex-col gap-1">
            <p className="font-bold bg-gradient-to-r from-cyan-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">© 2025 Extraction & Verification Platform</p>
            <p>Powered by Gemini 3 Advanced Logic & Multimodal Vision</p>
          </div>
          <div className="flex gap-8 mt-6 md:mt-0 font-bold uppercase tracking-widest">
            <a href="#" className="hover:text-cyan-500 transition-colors">Docs</a>
            <a href="#" className="hover:text-purple-500 transition-colors">Privacy</a>
            <a href="#" className="hover:text-pink-500 transition-colors">Security</a>
          </div>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(40px); }
          to { opacity: 1; transform: translateX(0); }
        }
        ::-webkit-scrollbar {
          width: 8px;
        }
        ::-webkit-scrollbar-track {
          background: ${dm ? '#1e293b' : '#f1f5f9'};
        }
        ::-webkit-scrollbar-thumb {
          background: ${dm ? '#475569' : '#cbd5e1'};
          border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: ${dm ? '#64748b' : '#94a3b8'};
        }
      `}} />
    </div>
  );
};

export default App;
