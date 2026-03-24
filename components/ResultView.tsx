
import React, { useState, useEffect, useRef } from 'react';
import { ProcessResult, VerificationCheck } from '../types';
import { chatWithDocument } from '../services/geminiService';
import { useToast } from './ToastNotification';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  RadarController,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  RadarController,
);

interface ResultViewProps {
  result: ProcessResult;
  onBack: () => void;
  onUpdate?: (updated: ProcessResult) => void;
  darkMode?: boolean;
}

const ResultView: React.FC<ResultViewProps> = ({ result, onBack, onUpdate, darkMode: dm = false }) => {
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedEntities, setEditedEntities] = useState(result.entities);
  const { addToast } = useToast();
  
  // Chat Assistant State
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState(result.chatHistory || []);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setEditedEntities(result.entities);
    setIsEditing(false);
    setChatHistory(result.chatHistory || [{ role: 'ai', text: 'I have reviewed this document. What would you like to know?' }]);
  }, [result]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleEntityChange = (idx: number, newValue: string) => {
    const updated = [...editedEntities];
    updated[idx] = { ...updated[idx], value: newValue };
    setEditedEntities(updated);
  };

  const handleSave = () => {
    if (onUpdate) {
      onUpdate({ ...result, entities: editedEntities, chatHistory });
    }
    setIsEditing(false);
  };

  const handleSendChat = async () => {
    if (!chatMessage.trim() || isChatLoading) return;
    
    // Check if onUpdate is passed, if not, chat persistence fails, but demo still works live
    const newChatHistory = [...chatHistory, { role: 'user' as const, text: chatMessage }];
    setChatHistory(newChatHistory);
    setChatMessage('');
    setIsChatLoading(true);

    try {
      const resp = await chatWithDocument(chatMessage, chatHistory, result);
      const finalHistory = [...newChatHistory, { role: 'ai' as const, text: resp }];
      setChatHistory(finalHistory);
      if (onUpdate) onUpdate({ ...result, chatHistory: finalHistory });
    } catch (error) {
      console.error(error);
      const errHistory = [...newChatHistory, { role: 'ai' as const, text: "Sorry, I encountered an error communicating with the API. Please try again." }];
      setChatHistory(errHistory);
    } finally {
      setIsChatLoading(false);
    }
  };

  const getLayerScore = (layerType: string) => {
    const checks = result.verificationResults.filter(v => v.type === layerType);
    if (checks.length === 0) return 0;
    const passed = checks.filter(c => c.status === 'passed').length;
    const warning = checks.filter(c => c.status === 'warning').length;
    return ((passed * 100) + (warning * 50)) / checks.length;
  };

  const radarData = {
    labels: ['Syntactic', 'Semantic', 'Contextual', 'Authenticity', 'Completeness'],
    datasets: [{
      label: 'Verification Integrity',
      data: [
        getLayerScore('Syntactic'),
        getLayerScore('Semantic'),
        getLayerScore('Contextual'),
        getLayerScore('Authenticity'),
        getLayerScore('Completeness'),
      ],
      backgroundColor: dm ? 'rgba(99, 102, 241, 0.4)' : 'rgba(99, 102, 241, 0.2)',
      borderColor: 'rgba(99, 102, 241, 1)',
      borderWidth: 2,
      pointBackgroundColor: 'rgba(99, 102, 241, 1)',
      pointBorderColor: '#fff',
    }]
  };

  const radarOptions = {
    scales: {
      r: {
        beginAtZero: true,
        max: 100,
        ticks: { display: false },
        grid: { color: dm ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' },
        angleLines: { color: dm ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)' },
        pointLabels: { color: dm ? 'rgba(148, 163, 184, 1)' : 'rgba(100, 116, 139, 1)' }
      }
    },
    plugins: { legend: { display: false } }
  };

  const downloadFile = (content: string, fileName: string, contentType: string) => {
    const a = document.createElement('a');
    const file = new Blob([content], { type: contentType });
    a.href = URL.createObjectURL(file);
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportJSON = () => {
    const dataStr = JSON.stringify(result, null, 2);
    downloadFile(dataStr, `extraction_${result.id}.json`, 'application/json');
    setShowExportMenu(false);
  };

  const copyToClipboard = () => {
    const dataStr = JSON.stringify(result, null, 2);
    navigator.clipboard.writeText(dataStr);
    addToast('JSON copied to clipboard!', 'success');
    setShowExportMenu(false);
  };

  const exportExcel = () => {
    // Basic XML Spreadsheet 2003 format for Excel without external libs
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
    <?mso-application progid="Excel.Sheet"?>
    <Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
      <Worksheet ss:Name="Extraction Results">
        <Table>
          <Row>
            <Cell><Data ss:Type="String">Section</Data></Cell>
            <Cell><Data ss:Type="String">Field</Data></Cell>
            <Cell><Data ss:Type="String">Value</Data></Cell>
            <Cell><Data ss:Type="String">Confidence/Status</Data></Cell>
          </Row>`;
    
    result.entities.forEach(e => {
      xml += `<Row>
        <Cell><Data ss:Type="String">ENTITY</Data></Cell>
        <Cell><Data ss:Type="String">${e.field}</Data></Cell>
        <Cell><Data ss:Type="String">${String(e.value).replace(/[<>&'"]/g, '')}</Data></Cell>
        <Cell><Data ss:Type="String">${(e.confidence * 100).toFixed(1)}%</Data></Cell>
      </Row>`;
    });

    result.verificationResults.forEach(v => {
      xml += `<Row>
        <Cell><Data ss:Type="String">VERIFICATION</Data></Cell>
        <Cell><Data ss:Type="String">${v.type}</Data></Cell>
        <Cell><Data ss:Type="String">${String(v.status).toUpperCase()}</Data></Cell>
        <Cell><Data ss:Type="String">${v.message.replace(/[<>&'"]/g, '')}</Data></Cell>
      </Row>`;
    });

    xml += `</Table></Worksheet></Workbook>`;
    downloadFile(xml, `extraction_${result.id}.xls`, 'application/vnd.ms-excel');
    setShowExportMenu(false);
  };

  const exportCSV = () => {
    const headers = ["SECTION", "FIELD/TYPE", "VALUE/STATUS", "CONFIDENCE/MESSAGE"];
    const rows = [
      ...result.entities.map(e => ["ENTITY", e.field, Array.isArray(e.value) ? e.value.join(';') : e.value, `${(e.confidence * 100).toFixed(1)}%`]),
      ...result.verificationResults.map(v => ["VERIFICATION", v.type, v.status, v.message])
    ];

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    downloadFile(csvContent, `extraction_${result.id}.csv`, 'text/csv');
    setShowExportMenu(false);
  };

  const getMethodConfig = (method: VerificationCheck['method']) => {
    switch (method) {
      case 'Rule-based': 
        return { style: dm ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200', label: 'Rule Engine', icon: 'fa-code' };
      case 'NLP-based': 
        return { style: dm ? 'bg-purple-900/30 text-purple-400 border-purple-800/50' : 'bg-purple-50 text-purple-600 border-purple-100', label: 'Semantic LLM', icon: 'fa-language' };
      case 'ML-assisted': 
        return { style: dm ? 'bg-indigo-900/30 text-indigo-400 border-indigo-800/50' : 'bg-indigo-50 text-indigo-600 border-indigo-100', label: 'Neural Web', icon: 'fa-brain-circuit' };
      default: 
        return { style: dm ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-50 text-slate-500 border-slate-100', label: 'Check', icon: 'fa-check' };
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button 
          onClick={onBack}
          className={`flex items-center gap-2 group font-bold transition-colors ${dm ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <i className="fas fa-arrow-left group-hover:-translate-x-1 transition-transform"></i>
          Back to Dashboard
        </button>
        <div className="flex gap-2 relative">
          {isEditing ? (
            <>
              <button 
                onClick={() => { setIsEditing(false); setEditedEntities(result.entities); }} 
                className={`flex items-center gap-2 border px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors ${dm ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
              >
                Cancel
              </button>
              <button 
                onClick={handleSave} 
                className="flex items-center gap-2 bg-indigo-600 border border-indigo-600 px-4 py-2 rounded-lg text-sm font-bold text-white hover:bg-indigo-700 shadow-sm transition-colors"
              >
                <i className="fas fa-save text-white"></i>
                Save
              </button>
            </>
          ) : (
            <button 
              onClick={() => setIsEditing(true)} 
              className={`flex items-center gap-2 border px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors ${dm ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
            >
              <i className="fas fa-edit text-indigo-600"></i>
              Edit
            </button>
          )}

          <button 
            onClick={() => setShowExportMenu(!showExportMenu)}
            className={`flex items-center gap-2 border px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors ${dm ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            <i className="fas fa-download text-indigo-600"></i>
            Export Data
            <i className={`fas fa-chevron-down text-[10px] transition-transform ${showExportMenu ? 'rotate-180' : ''}`}></i>
          </button>

          {showExportMenu && (
            <div className={`absolute right-0 top-full mt-2 w-56 border rounded-xl shadow-xl z-50 py-2 animate-fadeIn ${dm ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <button onClick={copyToClipboard} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 font-bold ${dm ? 'text-slate-300 hover:bg-slate-700 hover:text-indigo-400' : 'text-slate-700 hover:bg-slate-50 hover:text-indigo-600'}`}>
                <i className="fas fa-copy w-4 text-center"></i>
                Copy JSON
              </button>
              <div className={`my-1 border-t ${dm ? 'border-slate-700' : 'border-slate-100'}`}></div>
              <button onClick={exportJSON} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 font-bold ${dm ? 'text-slate-300 hover:bg-indigo-900/30 hover:text-indigo-400' : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-600'}`}>
                <i className="fas fa-file-code w-4 text-center"></i>
                Download JSON
              </button>
              <button onClick={exportExcel} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 font-bold ${dm ? 'text-slate-300 hover:bg-emerald-900/30 hover:text-emerald-400' : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-600'}`}>
                <i className="fas fa-file-excel w-4 text-center"></i>
                Download Excel (.xls)
              </button>
              <button onClick={exportCSV} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 font-bold ${dm ? 'text-slate-300 hover:bg-indigo-900/30 hover:text-indigo-400' : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-600'}`}>
                <i className="fas fa-file-csv w-4 text-center"></i>
                Download CSV
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Viewer & Meta (Span 4) */}
        <div className="xl:col-span-4 space-y-6 flex flex-col">
          {result.fileData ? (
            <div className={`p-4 rounded-2xl border shadow-sm flex-1 max-h-[500px] overflow-hidden flex flex-col ${dm ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <h3 className={`font-bold mb-4 flex items-center gap-2 text-sm uppercase tracking-widest ${dm ? 'text-slate-300' : 'text-slate-600'}`}>
                <i className="fas fa-eye text-indigo-500"></i>
                Original Document
              </h3>
              <div className="flex-1 rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center">
                {result.fileData.mimeType.startsWith('image/') ? (
                  <img src={`data:${result.fileData.mimeType};base64,${result.fileData.data}`} className="w-full h-full object-contain" alt="source document" />
                ) : result.fileData.mimeType === 'application/pdf' ? (
                  <object data={`data:${result.fileData.mimeType};base64,${result.fileData.data}`} type="application/pdf" className="w-full h-full">
                    <p className="text-white text-xs p-4 text-center">PDF Viewer not supported. Please download to view.</p>
                  </object>
                ) : (
                  <i className="fas fa-file-alt text-6xl text-slate-700"></i>
                )}
              </div>
            </div>
          ) : (
            <div className={`p-6 rounded-2xl border shadow-sm overflow-hidden flex-1 max-h-[500px] flex flex-col ${dm ? 'bg-slate-800 border-slate-700' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
              <h3 className="font-bold text-white mb-4 text-xs uppercase tracking-widest flex items-center gap-2 opacity-60">
                <i className="fas fa-terminal text-[10px]"></i>
                Source Text
              </h3>
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50 flex-1 overflow-auto">
                <pre className="text-[10px] font-mono whitespace-pre-wrap leading-relaxed opacity-90 text-indigo-300">
                  {result.rawText}
                </pre>
              </div>
            </div>
          )}

          <div className={`p-6 rounded-2xl border shadow-sm ${dm ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
            <h3 className={`text-sm font-bold mb-4 flex items-center gap-2 ${dm ? 'text-white' : 'text-slate-800'}`}>
              <i className="fas fa-chart-line text-indigo-500"></i>
              Verification Signature
            </h3>
            <div className="h-48 flex items-center justify-center">
              <Radar data={radarData} options={radarOptions} />
            </div>
          </div>
        </div>

        {/* MIDDLE COLUMN: Data & AI Chat (Span 8) */}
        <div className="xl:col-span-8 space-y-6">
          <div className={`rounded-2xl border shadow-sm overflow-hidden ${dm ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
            <div className={`px-6 py-4 flex justify-between items-center border-b ${dm ? 'border-slate-700 bg-slate-800' : 'border-slate-100 bg-white'}`}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-500 flex items-center justify-center">
                  <i className="fas fa-database text-sm"></i>
                </div>
                <h3 className={`font-bold ${dm ? 'text-white' : 'text-slate-800'}`}>Extracted Schema</h3>
              </div>
              <span className={`text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-widest ${dm ? 'bg-slate-700 text-slate-400' : 'bg-slate-100 text-slate-500'}`}>
                {result.entities.length} Keys
              </span>
            </div>
            <div className={`grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x ${dm ? 'divide-slate-700' : 'divide-slate-100'}`}>
              {(isEditing ? editedEntities : result.entities).map((entity, idx) => (
                <div key={idx} className={`px-4 py-3 border-b transition-colors ${dm ? 'border-slate-700 hover:bg-slate-700/30' : 'border-slate-100 hover:bg-slate-50/50'}`}>
                  <div className="flex justify-between items-start mb-1">
                    <p className={`text-[10px] font-black uppercase tracking-widest ${dm ? 'text-slate-400' : 'text-slate-400'}`}>{entity.field}</p>
                    <span className={`text-[10px] font-bold ${entity.confidence > 0.9 ? 'text-emerald-500' : entity.confidence > 0.7 ? 'text-amber-500' : 'text-rose-500'}`}>
                      {(entity.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                  {isEditing ? (
                    <input 
                      type="text" 
                      value={Array.isArray(entity.value) ? entity.value.join(', ') : entity.value} 
                      onChange={(e) => handleEntityChange(idx, e.target.value)}
                      className={`w-full text-sm font-bold leading-tight border rounded px-2 py-1 outline-none focus:ring-2 shadow-inner ${dm ? 'bg-slate-900 border-slate-600 text-white focus:ring-indigo-500/50' : 'bg-white border-indigo-200 text-slate-800 focus:ring-indigo-500/50'}`}
                    />
                  ) : (
                    <p className={`font-bold text-sm leading-tight ${dm ? 'text-white' : 'text-slate-800'}`}>
                      {Array.isArray(entity.value) ? entity.value.join(', ') : entity.value}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Verification Engine */}
            <div className={`rounded-2xl border shadow-sm overflow-hidden flex flex-col ${dm ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <div className={`px-6 py-5 flex justify-between items-center border-b ${dm ? 'border-slate-700' : 'border-slate-100'}`}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-500 flex items-center justify-center">
                    <i className="fas fa-shield-halved text-sm"></i>
                  </div>
                  <h3 className={`font-bold ${dm ? 'text-white' : 'text-slate-800'}`}>Intelligent Verification</h3>
                </div>
              </div>
              <div className="p-6 space-y-6 flex-1 overflow-y-auto max-h-[400px]">
                {result.verificationResults.map((check) => {
                  const config = getMethodConfig(check.method);
                  return (
                    <div key={check.id} className="relative group pl-8">
                      <div className={`absolute left-0 top-1 w-5 h-5 rounded-full flex items-center justify-center text-[10px] shadow-sm z-10 ${
                        check.status === 'passed' ? 'bg-emerald-100 text-emerald-600' : check.status === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'
                      }`}>
                        <i className={`fas ${check.status === 'passed' ? 'fa-check' : check.status === 'warning' ? 'fa-exclamation' : 'fa-xmark'}`}></i>
                      </div>
                      <div className={`absolute left-2.5 top-6 bottom-[-24px] w-px ${dm ? 'bg-slate-700 group-last:bg-transparent' : 'bg-slate-200 group-last:bg-transparent'}`}></div>
                      
                      <div className="mb-1 flex items-center gap-2">
                        <span className={`text-xs font-black uppercase tracking-widest ${dm ? 'text-slate-300' : 'text-slate-800'}`}>{check.type}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border flex items-center gap-1 ${config.style}`}>
                          <i className={`fas ${config.icon} text-[8px]`}></i>
                          {config.label}
                        </span>
                      </div>
                      <p className={`text-sm font-semibold mb-2 ${dm ? 'text-slate-400' : 'text-slate-600'}`}>{check.message}</p>
                      {check.details && (
                        <div className={`p-3 rounded-lg text-xs leading-relaxed font-mono ${dm ? 'bg-slate-900 text-slate-400 border border-slate-700' : 'bg-slate-50 text-slate-500 border border-slate-100'}`}>
                          <i className="fas fa-lightbulb text-amber-500 mr-2"></i>
                          {check.details}
                          {check.sources && check.sources.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-slate-200/50 flex gap-2">
                              {check.sources.map(src => (
                                <a key={src} href={src} target="_blank" rel="noreferrer" className="text-indigo-500 hover:text-indigo-400 underline decoration-indigo-200 inline-flex items-center gap-1">
                                  Source <i className="fas fa-external-link-alt text-[8px]"></i>
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AI Document Chat */}
            <div className={`rounded-2xl border shadow-sm overflow-hidden flex flex-col h-[400px] lg:h-auto ${dm ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <div className={`px-6 py-5 flex justify-between items-center border-b ${dm ? 'border-slate-700 bg-slate-900/50' : 'border-slate-100 bg-slate-50/50'}`}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center animate-pulse">
                    <i className="fas fa-wand-magic-sparkles text-sm"></i>
                  </div>
                  <div>
                    <h3 className={`font-bold ${dm ? 'text-white' : 'text-slate-800'}`}>AI Intelligence Assistant</h3>
                    <p className={`text-[10px] font-black uppercase tracking-widest ${dm ? 'text-slate-500' : 'text-slate-400'}`}>Talk to this document</p>
                  </div>
                </div>
              </div>

              <div className={`flex-1 p-4 overflow-y-auto space-y-4 ${dm ? 'bg-slate-800/50' : 'bg-slate-50/50'}`}>
                {chatHistory.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm font-semibold shadow-sm ${
                      msg.role === 'user' 
                        ? 'bg-indigo-600 text-white rounded-tr-none' 
                        : (dm ? 'bg-slate-700 text-slate-200 rounded-tl-none' : 'bg-white border border-slate-200 text-slate-700 rounded-tl-none')
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isChatLoading && (
                  <div className="flex justify-start">
                    <div className={`max-w-[85%] rounded-2xl rounded-tl-none px-4 py-2.5 text-sm font-semibold shadow-sm flex items-center gap-2 ${dm ? 'bg-slate-700 text-slate-200' : 'bg-white border border-slate-200 text-slate-700'}`}>
                      <i className="fas fa-circle-notch fa-spin text-indigo-500"></i>
                      Thinking...
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className={`p-4 border-t ${dm ? 'border-slate-700 bg-slate-800' : 'border-slate-100 bg-white'}`}>
                <div className="relative">
                  <input 
                    type="text" 
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    onKeyDown={(e) => { if(e.key === 'Enter') handleSendChat() }}
                    placeholder="Ask a question about this file..."
                    disabled={isChatLoading}
                    className={`w-full py-3 pl-4 pr-12 rounded-xl border outline-none text-sm transition-all focus:ring-2 disabled:opacity-50 ${dm ? 'bg-slate-900 border-slate-600 text-white focus:ring-indigo-500/50' : 'bg-slate-50 border-slate-200 text-slate-800 focus:ring-indigo-100 focus:bg-white'}`}
                  />
                  <button 
                    onClick={handleSendChat}
                    disabled={!chatMessage.trim() || isChatLoading}
                    className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center transition-all ${!chatMessage.trim() || isChatLoading ? 'text-slate-400' : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-lg shadow-indigo-200'}`}
                  >
                    <i className="fas fa-paper-plane text-xs"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultView;
