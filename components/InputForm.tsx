
import React, { useState, useRef, useEffect } from 'react';
import { DataType } from '../types';

interface QueueItem {
  id: string;
  text: string;
  type: DataType;
  file?: { data: string, mimeType: string, name: string };
  previewUrl?: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
}

interface InputFormProps {
  onProcessBatch: (items: QueueItem[]) => Promise<void>;
  isLoading: boolean;
}

const InputForm: React.FC<InputFormProps> = ({ onProcessBatch, isLoading }) => {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [currentType, setCurrentType] = useState<DataType>(DataType.RESUME);
  const [pastedText, setPastedText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showSchemaBuilder, setShowSchemaBuilder] = useState(false);
  const [customFields, setCustomFields] = useState<string[]>([]);
  const [newFieldName, setNewFieldName] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  // Cleanup preview URLs
  useEffect(() => {
    return () => {
      queue.forEach(item => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  const addToQueue = (text: string, type: DataType, file?: File) => {
    const id = Math.random().toString(36).substr(2, 9);
    
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined;
        
        const newItem: QueueItem = {
          id,
          text: '',
          type,
          file: {
            data: base64String,
            mimeType: file.type,
            name: file.name
          },
          previewUrl,
          status: 'pending'
        };
        setQueue(prev => [...prev, newItem]);
      };
      reader.readAsDataURL(file);
    } else if (text.trim()) {
      const newItem: QueueItem = {
        id,
        text,
        type,
        status: 'pending'
      };
      setQueue(prev => [...prev, newItem]);
      setPastedText('');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    (Array.from(files) as File[]).forEach(file => addToQueue('', currentType, file));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFromQueue = (id: string) => {
    setQueue(prev => {
      const item = prev.find(i => i.id === id);
      if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
      return prev.filter(i => i.id !== id);
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (!files) return;
    (Array.from(files) as File[]).forEach(file => addToQueue('', currentType, file));
  };

  const handleProcess = async () => {
    if (queue.length === 0) return;
    await onProcessBatch(queue);
    setQueue([]);
  };

  const triggerFileSelect = () => fileInputRef.current?.click();

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-8 border-b border-slate-100 bg-slate-50/50">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">Batch Extraction Center</h2>
              <p className="text-slate-500">Add multiple documents, spreadsheets, or text snippets to process them all at once.</p>
            </div>
            <div className="flex items-center gap-2 bg-indigo-600 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg shadow-indigo-200">
              <i className="fas fa-layer-group"></i>
              {queue.length} ITEMS QUEUED
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Left: Input Selection */}
            <div className="space-y-4">
              <label className="block text-sm font-semibold text-slate-700">1. Select Category for New Items</label>
              <div className="flex flex-wrap gap-2">
                {Object.values(DataType).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCurrentType(cat)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition-all border ${
                      currentType === cat 
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' 
                        : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative group">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  className="hidden" 
                  multiple
                  accept=".pdf,image/*,.doc,.docx,.xls,.xlsx,.csv"
                />
                <div 
                  onClick={triggerFileSelect}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer ${
                    isDragging 
                      ? 'border-indigo-500 bg-indigo-50/80 scale-[1.02] shadow-xl shadow-indigo-100' 
                      : 'border-slate-300 hover:border-indigo-500 hover:bg-indigo-50/50 group-hover:scale-[1.01]'
                  }`}
                >
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 transition-all ${
                    isDragging ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 animate-bounce' : 'bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white'
                  }`}>
                    <i className={`fas ${isDragging ? 'fa-cloud-arrow-up' : 'fa-file-excel'} text-2xl`}></i>
                  </div>
                  <p className={`text-sm font-bold ${isDragging ? 'text-indigo-600' : 'text-slate-700'}`}>
                    {isDragging ? 'Drop Files Now!' : 'Click or Drag Multiple Files'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">PDF, Excel, Images, Word, CSV</p>
                </div>
              </div>
            </div>

            {/* Right: Text Input + Schema Builder */}
            <div className="space-y-4">
              <label className="block text-sm font-semibold text-slate-700">2. Or Paste Content</label>
              <div className="relative">
                <textarea
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  className="w-full h-[150px] p-4 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-mono text-sm bg-white resize-none shadow-inner"
                  placeholder="Paste raw text here..."
                />
                <button 
                  disabled={!pastedText.trim()}
                  onClick={() => addToQueue(pastedText, currentType)}
                  className="absolute bottom-4 right-4 bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <i className="fas fa-plus"></i> Add Text to Queue
                </button>
              </div>

              {/* Custom Schema Builder Toggle */}
              <button 
                onClick={() => setShowSchemaBuilder(!showSchemaBuilder)}
                className="w-full flex items-center justify-between px-4 py-3 bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-xl text-sm font-bold text-purple-700 hover:from-purple-100 hover:to-indigo-100 transition-all"
              >
                <div className="flex items-center gap-2">
                  <i className="fas fa-wand-magic-sparkles"></i>
                  Custom Extraction Schema
                </div>
                <div className="flex items-center gap-2">
                  {customFields.length > 0 && (
                    <span className="bg-purple-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full">{customFields.length} fields</span>
                  )}
                  <i className={`fas fa-chevron-down text-[10px] transition-transform ${showSchemaBuilder ? 'rotate-180' : ''}`}></i>
                </div>
              </button>
              
              {showSchemaBuilder && (
                <div className="border border-purple-200 rounded-xl p-4 bg-white space-y-3 animate-fadeIn">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Define specific fields to extract</p>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={newFieldName}
                      onChange={(e) => setNewFieldName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newFieldName.trim()) {
                          setCustomFields(prev => [...prev, newFieldName.trim()]);
                          setNewFieldName('');
                        }
                      }}
                      placeholder="e.g. Company Name, Total Amount..."
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                    <button 
                      disabled={!newFieldName.trim()}
                      onClick={() => { setCustomFields(prev => [...prev, newFieldName.trim()]); setNewFieldName(''); }}
                      className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <i className="fas fa-plus"></i>
                    </button>
                  </div>
                  {customFields.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {customFields.map((field, idx) => (
                        <span key={idx} className="inline-flex items-center gap-1.5 bg-purple-50 border border-purple-200 text-purple-700 px-3 py-1.5 rounded-lg text-xs font-bold">
                          {field}
                          <button onClick={() => setCustomFields(prev => prev.filter((_, i) => i !== idx))} className="text-purple-400 hover:text-purple-700">
                            <i className="fas fa-xmark text-[10px]"></i>
                          </button>
                        </span>
                      ))}
                      <button onClick={() => setCustomFields([])} className="text-[10px] font-bold text-slate-400 hover:text-rose-500 uppercase px-2">
                        Clear All
                      </button>
                    </div>
                  )}
                  <p className="text-[10px] text-slate-400 italic">These fields will be prioritized during AI extraction. Press Enter or click + to add.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Queue Display */}
        <div className="p-8">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
            <i className="fas fa-list-ul"></i> Pending Processing Queue
          </h3>
          
          {queue.length === 0 ? (
            <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-2xl bg-slate-50/30">
              <div className="text-slate-300 mb-3"><i className="fas fa-inbox text-4xl"></i></div>
              <p className="text-slate-400 text-sm italic">Queue is currently empty. Add items above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {queue.map((item) => (
                <div key={item.id} className="group relative bg-white border border-slate-200 rounded-xl p-4 hover:border-indigo-300 hover:shadow-lg transition-all animate-fadeIn">
                  <button 
                    onClick={() => removeFromQueue(item.id)}
                    className="absolute -top-2 -right-2 bg-white border border-slate-200 text-slate-400 hover:text-red-500 h-8 w-8 rounded-full shadow-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all z-10"
                  >
                    <i className="fas fa-times text-xs"></i>
                  </button>
                  
                  <div className="flex items-start gap-3">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      item.file ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-50 text-slate-400'
                    }`}>
                      {item.previewUrl ? (
                        <img src={item.previewUrl} className="w-full h-full object-cover rounded-lg" alt="preview" />
                      ) : (
                        <i className={`fas ${
                          item.file?.name.endsWith('.xls') || item.file?.name.endsWith('.xlsx') || item.file?.name.endsWith('.csv') 
                          ? 'fa-file-excel' 
                          : item.file ? 'fa-file-lines' : 'fa-align-left'
                        } text-xl`}></i>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-indigo-600 uppercase mb-1">{item.type}</p>
                      <p className="text-sm font-bold text-slate-800 truncate">
                        {item.file ? item.file.name : (item.text.substring(0, 30) + '...')}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Awaiting Task</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 flex justify-end gap-4">
             <button 
              disabled={queue.length === 0 || isLoading}
              onClick={() => setQueue([])}
              className="px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-all disabled:opacity-0"
            >
              Clear Queue
            </button>
            <button 
              disabled={queue.length === 0 || isLoading}
              onClick={handleProcess}
              className={`flex items-center gap-3 px-10 py-4 rounded-xl font-bold text-lg transition-all shadow-xl ${
                isLoading || queue.length === 0
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-indigo-200 active:scale-95'
              }`}
            >
              {isLoading ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  Processing Batch...
                </>
              ) : (
                <>
                  <i className="fas fa-bolt"></i>
                  Process {queue.length} {queue.length === 1 ? 'Item' : 'Items'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InputForm;
