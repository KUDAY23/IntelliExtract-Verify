
import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import InputForm from './components/InputForm';
import ResultView from './components/ResultView';
import Login from './components/Login';
import ToastContainer, { useToast } from './components/ToastNotification';
import { DataType, ProcessResult } from './types';
import { processSemiCategorizedData } from './services/geminiService';

interface QueueItem {
  id: string;
  text: string;
  type: DataType;
  file?: { data: string, mimeType: string, name: string };
  previewUrl?: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
}

const App: React.FC = () => {
  const [view, setView] = useState<'dashboard' | 'input' | 'result'>('dashboard');
  const [history, setHistory] = useState<ProcessResult[]>([]);
  const [activeResult, setActiveResult] = useState<ProcessResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [processingStage, setProcessingStage] = useState('');
  const [processingProgress, setProcessingProgress] = useState(0);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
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

  const handleProcessBatch = async (items: QueueItem[]) => {
    setIsLoading(true);
    let successCount = 0;
    const CONCURRENCY_LIMIT = 3;

    try {
      // Split items into chunks of CONCURRENCY_LIMIT
      for (let i = 0; i < items.length; i += CONCURRENCY_LIMIT) {
        const chunk = items.slice(i, i + CONCURRENCY_LIMIT);
        setProcessingStage(`Processing batch ${Math.floor(i / CONCURRENCY_LIMIT) + 1} of ${Math.ceil(items.length / CONCURRENCY_LIMIT)}...`);
        
        const results = await Promise.all(chunk.map(async (item, idx) => {
          try {
            const result = await processSemiCategorizedData(item.text, item.type, item.file);
            return { success: true, result };
          } catch (err) {
            console.error(`Error processing ${item.id}:`, err);
            return { success: false };
          }
        }));

        const successfulResults = results.filter(r => r.success && r.result).map(r => r.result!);
        setHistory(prev => [...successfulResults, ...prev]);
        successCount += successfulResults.length;
        setProcessingProgress(((i + chunk.length) / items.length) * 100);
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
      <>
        <Login onLogin={handleLogin} darkMode={dm} />
        <ToastContainer toasts={toasts} onRemove={removeToast} />
        <button onClick={() => setDarkMode(!dm)} className={`fixed top-6 right-6 h-10 w-10 rounded-full flex items-center justify-center cursor-pointer transition-all shadow-lg ${dm ? 'bg-slate-800 border border-slate-700 hover:border-indigo-400' : 'bg-white border border-slate-200 hover:border-indigo-300'}`}>
          <i className={`fas ${dm ? 'fa-sun text-amber-400' : 'fa-moon text-slate-500'}`}></i>
        </button>
      </>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-300 ${dm ? 'bg-slate-900' : 'bg-slate-50'}`}>
      {/* Navigation */}
      <nav className={`backdrop-blur-md border-b sticky top-0 z-50 transition-colors duration-300 ${dm ? 'bg-slate-800/80 border-slate-700' : 'bg-white/80 border-slate-200'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer group" onClick={() => setView('dashboard')}>
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200/50 group-hover:scale-110 transition-transform">
              <i className="fas fa-microchip"></i>
            </div>
            <div>
              <span className={`font-black text-xl tracking-tight block leading-none ${dm ? 'text-white' : 'text-slate-800'}`}>IntelliExtract</span>
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Verification Platform</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className={`hidden md:flex items-center gap-6 text-sm font-bold ${dm ? 'text-slate-400' : 'text-slate-500'}`}>
              <button onClick={() => setView('dashboard')} className={`hover:text-indigo-600 transition-colors ${view === 'dashboard' ? 'text-indigo-600' : ''}`}>Dashboard</button>
              <button onClick={() => setView('input')} className={`hover:text-indigo-600 transition-colors ${view === 'input' ? 'text-indigo-600' : ''}`}>Process Data</button>
            </div>
            
            {/* Dark Mode Toggle */}
            <button 
              onClick={() => setDarkMode(!dm)} 
              className={`h-10 w-10 rounded-full flex items-center justify-center cursor-pointer transition-all border ${dm ? 'bg-slate-700 border-slate-600 hover:border-indigo-400' : 'bg-slate-100 border-slate-200 hover:border-indigo-300'}`}
              title={dm ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <i className={`fas ${dm ? 'fa-sun text-amber-400' : 'fa-moon text-slate-400'} transition-transform`}></i>
            </button>

            <button 
              onClick={handleLogout}
              className={`h-10 w-10 rounded-full flex items-center justify-center cursor-pointer transition-all border ${dm ? 'bg-slate-700 border-slate-600 hover:border-rose-400/50 hover:text-rose-400' : 'bg-slate-100 border-slate-200 hover:border-rose-300 hover:text-rose-500'}`}
              title="Sign Out"
            >
              <i className={`fas fa-sign-out-alt ${dm ? 'text-slate-400' : 'text-slate-400'} group-hover:text-rose-500`}></i>
            </button>
          </div>
        </div>
      </nav>

      {/* Processing Progress Bar */}
      {isLoading && (
        <div className={`border-b ${dm ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} px-6 py-4`}>
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center gap-4 mb-2">
              <div className="animate-spin">
                <i className="fas fa-gear text-indigo-500"></i>
              </div>
              <span className={`text-sm font-bold ${dm ? 'text-slate-300' : 'text-slate-700'}`}>{processingStage || 'Initializing...'}</span>
              <span className="text-xs font-bold text-indigo-500 ml-auto">{Math.round(processingProgress)}%</span>
            </div>
            <div className={`w-full h-2 rounded-full overflow-hidden ${dm ? 'bg-slate-700' : 'bg-slate-100'}`}>
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${processingProgress}%` }}
              />
            </div>
            <div className={`flex justify-between mt-2 text-[10px] font-bold uppercase tracking-widest ${dm ? 'text-slate-500' : 'text-slate-400'}`}>
              <span>Extraction</span>
              <span>Verification</span>
              <span>Authenticity</span>
              <span>Complete</span>
            </div>
          </div>
        </div>
      )}

      <main className="flex-grow p-6 md:p-10 max-w-7xl mx-auto w-full">
        {view === 'dashboard' && (
          <Dashboard 
            history={history} 
            onSelect={handleSelectResult} 
            onNew={() => setView('input')}
            onDelete={handleDeleteResult}
            onClearAll={handleClearHistory}
            darkMode={dm}
          />
        )}

        {view === 'input' && (
          <div className="animate-fadeIn">
            <button 
              onClick={() => setView('dashboard')}
              className={`mb-8 transition-colors flex items-center gap-2 font-bold group ${dm ? 'text-slate-400 hover:text-indigo-400' : 'text-slate-500 hover:text-indigo-600'}`}
            >
              <i className="fas fa-arrow-left group-hover:-translate-x-1 transition-transform"></i>
              Back to Overview
            </button>
            <InputForm onProcessBatch={handleProcessBatch} isLoading={isLoading} />
          </div>
        )}

        {view === 'result' && activeResult && (
          <ResultView 
            result={activeResult} 
            onBack={() => setView('dashboard')} 
            onUpdate={handleUpdateResult}
            darkMode={dm}
          />
        )}
      </main>

      <footer className={`border-t py-10 mt-20 transition-colors duration-300 ${dm ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
        <div className={`max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center text-xs ${dm ? 'text-slate-500' : 'text-slate-400'}`}>
          <div className="flex flex-col gap-1">
            <p className={`font-bold ${dm ? 'text-slate-300' : 'text-slate-600'}`}>© 2025 Extraction & Verification Platform</p>
            <p>Powered by Gemini 3 Advanced Logic & Multimodal Vision</p>
          </div>
          <div className="flex gap-8 mt-6 md:mt-0 font-bold uppercase tracking-widest">
            <a href="#" className="hover:text-indigo-600 transition-colors">Docs</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">Privacy</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">Security</a>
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
