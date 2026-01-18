
import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import InputForm from './components/InputForm';
import ResultView from './components/ResultView';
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

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem('intel_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('intel_history', JSON.stringify(history));
  }, [history]);

  const handleProcessBatch = async (items: QueueItem[]) => {
    setIsLoading(true);
    let successCount = 0;
    
    try {
      // We process sequentially to ensure we don't overwhelm the API
      for (const item of items) {
        try {
          const result = await processSemiCategorizedData(item.text, item.type, item.file);
          setHistory(prev => [result, ...prev]);
          successCount++;
        } catch (itemError) {
          console.error(`Error processing item ${item.id}:`, itemError);
        }
      }
      
      if (successCount > 0) {
        setView('dashboard'); // Go back to dashboard to see results
      }
      
      if (successCount < items.length) {
        alert(`${items.length - successCount} items failed to process. Check logs for details.`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectResult = (result: ProcessResult) => {
    setActiveResult(result);
    setView('result');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer group" onClick={() => setView('dashboard')}>
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 group-hover:scale-110 transition-transform">
              <i className="fas fa-microchip"></i>
            </div>
            <div>
              <span className="font-black text-xl tracking-tight text-slate-800 block leading-none">IntelliExtract</span>
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Verification Platform</span>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-6 text-sm font-bold text-slate-500">
              <button onClick={() => setView('dashboard')} className={`hover:text-indigo-600 transition-colors ${view === 'dashboard' ? 'text-indigo-600' : ''}`}>Dashboard</button>
              <button onClick={() => setView('input')} className={`hover:text-indigo-600 transition-colors ${view === 'input' ? 'text-indigo-600' : ''}`}>Process Data</button>
            </div>
            <div className="h-10 w-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center cursor-pointer hover:border-indigo-300 transition-all">
              <i className="fas fa-user text-slate-400"></i>
            </div>
          </div>
        </div>
      </nav>

      <main className="flex-grow p-6 md:p-10 max-w-7xl mx-auto w-full">
        {view === 'dashboard' && (
          <Dashboard 
            history={history} 
            onSelect={handleSelectResult} 
            onNew={() => setView('input')} 
          />
        )}

        {view === 'input' && (
          <div className="animate-fadeIn">
            <button 
              onClick={() => setView('dashboard')}
              className="mb-8 text-slate-500 hover:text-indigo-600 transition-colors flex items-center gap-2 font-bold group"
            >
              <i className="fas fa-arrow-left group-hover:-translate-x-1 transition-transform"></i>
              Back to Overview
            </button>
            <InputForm onProcessBatch={handleProcessBatch} isLoading={isLoading} />
          </div>
        )}

        {view === 'result' && activeResult && (
          <ResultView result={activeResult} onBack={() => setView('dashboard')} />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-10 mt-20">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center text-slate-400 text-xs">
          <div className="flex flex-col gap-1">
            <p className="font-bold text-slate-600">© 2025 Extraction & Verification Platform</p>
            <p>Powered by Gemini 3 Advanced Logic & Multimodal Vision</p>
          </div>
          <div className="flex gap-8 mt-6 md:mt-0 font-bold uppercase tracking-widest">
            <a href="#" className="hover:text-indigo-600 transition-colors">Docs</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">Privacy</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">Security</a>
          </div>
        </div>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        ::-webkit-scrollbar {
          width: 8px;
        }
        ::-webkit-scrollbar-track {
          background: #f1f5f9;
        }
        ::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}} />
    </div>
  );
};

export default App;
