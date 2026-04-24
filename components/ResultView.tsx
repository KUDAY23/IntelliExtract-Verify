
import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import { ProcessResult, VerificationCheck } from '../types';
import { chatWithDocument } from '../services/geminiService';
import { useToast } from './ToastNotification';
import ThreeDCard from './ThreeDCard';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  RadarController,
  BarElement,
  CategoryScale,
  LinearScale,
  BarController,
} from 'chart.js';
import { Radar, Bar } from 'react-chartjs-2';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  RadarController,
  BarElement,
  CategoryScale,
  LinearScale,
  BarController,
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
      const newHistory = [...(result.editHistory || [])];
      result.entities.forEach((oldEntity, idx) => {
        const newEntity = editedEntities[idx];
        const oldVal = Array.isArray(oldEntity.value) ? oldEntity.value.join(', ') : String(oldEntity.value);
        const newVal = Array.isArray(newEntity.value) ? newEntity.value.join(', ') : String(newEntity.value);
        if (oldVal !== newVal) {
          newHistory.unshift({
            field: oldEntity.field,
            oldValue: oldVal,
            newValue: newVal,
            timestamp: new Date().toISOString()
          });
        }
      });
      onUpdate({ ...result, entities: editedEntities, chatHistory, editHistory: newHistory });
    }
    setIsEditing(false);
  };

  const handleSendChat = async () => {
    if (!chatMessage.trim() || isChatLoading) return;
    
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
      backgroundColor: dm ? 'rgba(6, 182, 212, 0.3)' : 'rgba(168, 85, 247, 0.15)',
      borderColor: dm ? 'rgba(6, 182, 212, 1)' : 'rgba(168, 85, 247, 1)',
      borderWidth: 2,
      pointBackgroundColor: '#f472b6',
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

  // Performance Graph Data
  const entityLabels = result.entities.map(e => {
    const label = e.field.length > 14 ? e.field.slice(0, 12) + '…' : e.field;
    return label;
  });
  const entityConfidences = result.entities.map(e => Math.round(e.confidence * 100));

  const verificationLayers = ['Syntactic', 'Semantic', 'Contextual', 'Authenticity', 'Completeness'];
  const verificationScores = verificationLayers.map(layer => Math.round(getLayerScore(layer)));

  const allLabels = [...entityLabels, ...verificationLayers];
  const allScores = [...entityConfidences, ...verificationScores];

  const getBarColor = (score: number) => {
    if (score >= 90) return 'rgba(16, 185, 129, 0.85)';
    if (score >= 70) return 'rgba(245, 158, 11, 0.85)';
    return 'rgba(244, 63, 94, 0.85)';
  };

  const getBarBorder = (score: number) => {
    if (score >= 90) return 'rgba(16, 185, 129, 1)';
    if (score >= 70) return 'rgba(245, 158, 11, 1)';
    return 'rgba(244, 63, 94, 1)';
  };

  const performanceData = {
    labels: allLabels,
    datasets: [{
      label: 'Score (%)',
      data: allScores,
      backgroundColor: allScores.map(s => getBarColor(s)),
      borderColor: allScores.map(s => getBarBorder(s)),
      borderWidth: 1.5,
      borderRadius: 6,
      borderSkipped: false as const,
      barThickness: 18,
    }]
  };

  const performanceOptions = {
    indexAxis: 'y' as const,
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      x: {
        beginAtZero: true,
        max: 100,
        grid: { color: dm ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' },
        ticks: {
          color: dm ? 'rgba(148,163,184,0.8)' : 'rgba(100,116,139,0.8)',
          font: { size: 10, weight: 700 as const },
          callback: (val: any) => `${val}%`,
        },
        border: { display: false },
      },
      y: {
        grid: { display: false },
        ticks: {
          color: dm ? 'rgba(148,163,184,1)' : 'rgba(100,116,139,1)',
          font: { size: 10, weight: 700 as const },
          padding: 8,
        },
        border: { display: false },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: dm ? 'rgba(15,23,42,0.95)' : 'rgba(255,255,255,0.95)',
        titleColor: dm ? '#e2e8f0' : '#1e293b',
        bodyColor: dm ? '#94a3b8' : '#64748b',
        borderColor: dm ? 'rgba(51,65,85,0.5)' : 'rgba(226,232,240,1)',
        borderWidth: 1,
        cornerRadius: 12,
        padding: 12,
        titleFont: { size: 12, weight: 800 as const },
        bodyFont: { size: 11 },
        displayColors: false,
        callbacks: {
          label: (ctx: any) => `Score: ${ctx.raw}%`,
        },
      },
    },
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
    const entityRows = result.entities.map(e => ({
      Section: 'ENTITY',
      Field: e.field,
      Value: Array.isArray(e.value) ? e.value.join('; ') : String(e.value),
      'Confidence/Status': `${(e.confidence * 100).toFixed(1)}%`
    }));
    const verRows = result.verificationResults.map(v => ({
      Section: 'VERIFICATION',
      Field: v.type,
      Value: v.status.toUpperCase(),
      'Confidence/Status': v.message
    }));
    const ws = XLSX.utils.json_to_sheet([...entityRows, ...verRows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Extraction Results');
    XLSX.writeFile(wb, `extraction_${result.id}.xlsx`);
    setShowExportMenu(false);
  };

  const exportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const statusColor = (s: string) => s === 'passed' ? '#10b981' : s === 'warning' ? '#f59e0b' : '#f43f5e';
    printWindow.document.write(`
      <html><head><title>Audit Report - ${result.id}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; color: #1e293b; }
        h1 { color: #4f46e5; margin-bottom: 4px; }
        .meta { color: #64748b; font-size: 13px; margin-bottom: 24px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
        th { background: #f1f5f9; text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; border-bottom: 2px solid #e2e8f0; }
        td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; font-size: 13px; }
        .badge { display: inline-block; padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; color: white; }
        .confidence { font-weight: 700; }
        h2 { color: #334155; margin-top: 32px; font-size: 16px; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px; }
        .footer { margin-top: 40px; text-align: center; color: #94a3b8; font-size: 11px; }
      </style></head><body>
      <h1>IntelliExtract Audit Report</h1>
      <div class="meta">ID: #${result.id} &bull; Type: ${result.dataType} &bull; Generated: ${new Date().toLocaleString()} &bull; Confidence: ${(result.overallConfidence * 100).toFixed(1)}%</div>
      <h2>Extracted Entities</h2>
      <table><tr><th>Field</th><th>Value</th><th>Confidence</th></tr>
      ${result.entities.map(e => `<tr><td><strong>${e.field}</strong></td><td>${Array.isArray(e.value) ? e.value.join(', ') : e.value}</td><td class="confidence" style="color:${e.confidence > 0.9 ? '#10b981' : e.confidence > 0.7 ? '#f59e0b' : '#f43f5e'}">${(e.confidence * 100).toFixed(1)}%</td></tr>`).join('')}
      </table>
      <h2>Verification Results</h2>
      <table><tr><th>Type</th><th>Method</th><th>Status</th><th>Message</th></tr>
      ${result.verificationResults.map(v => `<tr><td>${v.type}</td><td>${v.method}</td><td><span class="badge" style="background:${statusColor(v.status)}">${v.status.toUpperCase()}</span></td><td>${v.message}</td></tr>`).join('')}
      </table>
      <div class="footer">IntelliExtract & Verify Platform &bull; Powered by Gemini AI</div>
      </body></html>
    `);
    printWindow.document.close();
    printWindow.print();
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
        return { style: dm ? 'bg-cyan-900/30 text-cyan-400 border-cyan-800/50' : 'bg-cyan-50 text-cyan-600 border-cyan-100', label: 'Neural Web', icon: 'fa-brain-circuit' };
      default: 
        return { style: dm ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-50 text-slate-500 border-slate-100', label: 'Check', icon: 'fa-check' };
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-20 relative z-10">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <button 
          onClick={onBack}
          className={`flex items-center gap-3 group font-black transition-all ${dm ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
        >
          <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
            <i className="fas fa-arrow-left group-hover:-translate-x-1 transition-transform"></i>
          </div>
          Dashboard
        </button>
        <div className="flex gap-4 relative">
          {isEditing ? (
            <>
              <button 
                onClick={() => { setIsEditing(false); setEditedEntities(result.entities); }} 
                className={`flex items-center gap-2 border px-6 py-3 rounded-xl text-sm font-bold shadow-xl transition-all ${dm ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50'}`}
              >
                Cancel
              </button>
              <button 
                onClick={handleSave} 
                className="flex items-center gap-2 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 border border-transparent px-6 py-3 rounded-xl text-sm font-bold text-white hover:from-cyan-600 hover:via-purple-600 hover:to-pink-600 shadow-xl shadow-purple-200 transition-all active:scale-95"
              >
                <i className="fas fa-save"></i>
                Save Changes
              </button>
            </>
          ) : (
            <button 
              onClick={() => setIsEditing(true)} 
              className={`flex items-center gap-2 border px-6 py-3 rounded-xl text-sm font-bold shadow-xl transition-all ${dm ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50'}`}
            >
              <i className="fas fa-edit text-purple-500"></i>
              Edit Record
            </button>
          )}

          <button 
            onClick={() => setShowExportMenu(!showExportMenu)}
            className={`flex items-center gap-2 border px-6 py-3 rounded-xl text-sm font-bold shadow-xl transition-all ${dm ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50'}`}
          >
            <i className="fas fa-download text-purple-500"></i>
            Export Intelligence
            <i className={`fas fa-chevron-down text-[10px] transition-transform ${showExportMenu ? 'rotate-180' : ''}`}></i>
          </button>

          {showExportMenu && (
            <div className={`absolute right-0 top-full mt-4 w-64 border rounded-2xl shadow-2xl z-50 py-3 animate-fadeIn glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
              <button onClick={copyToClipboard} className={`w-full text-left px-5 py-3 text-sm flex items-center gap-3 font-bold transition-colors ${dm ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-700 hover:bg-slate-50'}`}>
                <i className="fas fa-copy w-5 text-cyan-500"></i>
                Copy JSON Payload
              </button>
              <div className={`my-2 border-t ${dm ? 'border-slate-700' : 'border-slate-100'}`}></div>
              <button onClick={exportJSON} className={`w-full text-left px-5 py-2.5 text-sm flex items-center gap-3 font-bold transition-colors ${dm ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-700 hover:bg-slate-50'}`}>
                <i className="fas fa-file-code w-5 text-purple-500"></i>
                JSON Format
              </button>
              <button onClick={exportExcel} className={`w-full text-left px-5 py-2.5 text-sm flex items-center gap-3 font-bold transition-colors ${dm ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-700 hover:bg-slate-50'}`}>
                <i className="fas fa-file-excel w-5 text-emerald-500"></i>
                Excel Spreadsheet
              </button>
              <button onClick={exportCSV} className={`w-full text-left px-5 py-2.5 text-sm flex items-center gap-3 font-bold transition-colors ${dm ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-700 hover:bg-slate-50'}`}>
                <i className="fas fa-file-csv w-5 text-pink-500"></i>
                CSV Data
              </button>
              <div className={`my-2 border-t ${dm ? 'border-slate-700' : 'border-slate-100'}`}></div>
              <button onClick={exportPDF} className={`w-full text-left px-5 py-3 text-sm flex items-center gap-3 font-bold transition-colors ${dm ? 'text-slate-300 hover:bg-rose-900/20 text-rose-400' : 'text-slate-700 hover:bg-rose-50 hover:text-rose-600'}`}>
                <i className="fas fa-file-pdf w-5"></i>
                Generate PDF Audit
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* LEFT COLUMN: Viewer & Meta */}
        <div className="xl:col-span-4 space-y-8 flex flex-col">
          <ThreeDCard className="flex-1">
            <div className={`p-8 rounded-3xl border shadow-2xl flex flex-col h-full glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
              <h3 className={`font-black mb-6 flex items-center gap-3 text-xs uppercase tracking-[0.2em] ${dm ? 'text-slate-300' : 'text-slate-500'}`}>
                <div className="w-2 h-2 rounded-full bg-gradient-to-r from-cyan-500 to-purple-500"></div>
                Source Visual
              </h3>
              <div className="flex-1 rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center border border-slate-800 shadow-inner min-h-[400px]">
                {result.fileData ? (
                  result.fileData.mimeType.startsWith('image/') ? (
                    <img src={`data:${result.fileData.mimeType};base64,${result.fileData.data}`} className="w-full h-full object-contain" alt="source" />
                  ) : (
                    <object data={`data:${result.fileData.mimeType};base64,${result.fileData.data}`} type="application/pdf" className="w-full h-full">
                      <div className="text-slate-500 text-xs p-8 text-center italic">Document preview active</div>
                    </object>
                  )
                ) : (
                  <div className="p-6 w-full h-full overflow-auto">
                    <pre className="text-[11px] font-mono whitespace-pre-wrap leading-relaxed text-purple-400/80">
                      {result.rawText}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </ThreeDCard>

          <ThreeDCard>
            <div className={`p-8 rounded-3xl border shadow-2xl glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
              <h3 className={`text-xs font-black mb-6 flex items-center gap-3 uppercase tracking-[0.2em] ${dm ? 'text-slate-300' : 'text-slate-500'}`}>
                <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                Integrity Map
              </h3>
              <div className="h-56 flex items-center justify-center">
                <Radar data={radarData} options={radarOptions} />
              </div>
            </div>
          </ThreeDCard>

          <ThreeDCard>
            <div className={`p-8 rounded-3xl border shadow-2xl glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
              <h3 className={`text-xs font-black mb-6 flex items-center gap-3 uppercase tracking-[0.2em] ${dm ? 'text-slate-300' : 'text-slate-500'}`}>
                <div className="w-2 h-2 rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500"></div>
                Performance Graph
              </h3>
              <div className="flex items-center gap-4 mb-4 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-sm bg-emerald-500/80"></div>
                  <span className={`text-[9px] font-bold uppercase tracking-wider ${dm ? 'text-slate-500' : 'text-slate-400'}`}>≥90%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-sm bg-amber-500/80"></div>
                  <span className={`text-[9px] font-bold uppercase tracking-wider ${dm ? 'text-slate-500' : 'text-slate-400'}`}>70-89%</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-sm bg-rose-500/80"></div>
                  <span className={`text-[9px] font-bold uppercase tracking-wider ${dm ? 'text-slate-500' : 'text-slate-400'}`}>&lt;70%</span>
                </div>
              </div>
              <div style={{ height: `${Math.max(200, allLabels.length * 32)}px` }}>
                <Bar data={performanceData} options={performanceOptions} />
              </div>
              <div className={`mt-4 pt-4 border-t flex items-center justify-between ${dm ? 'border-slate-700/50' : 'border-slate-200/50'}`}>
                <div className="flex items-center gap-2">
                  <i className={`fas fa-chart-simple text-xs ${dm ? 'text-cyan-400' : 'text-purple-500'}`}></i>
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${dm ? 'text-slate-500' : 'text-slate-400'}`}>Overall</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`text-lg font-black ${result.overallConfidence >= 0.9 ? 'text-emerald-500' : result.overallConfidence >= 0.7 ? 'text-amber-500' : 'text-rose-500'}`}>
                    {(result.overallConfidence * 100).toFixed(1)}%
                  </div>
                  <div className={`w-20 h-2 rounded-full overflow-hidden ${dm ? 'bg-slate-800' : 'bg-slate-100'}`}>
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ease-out ${
                        result.overallConfidence >= 0.9 ? 'bg-gradient-to-r from-emerald-500 to-cyan-400' :
                        result.overallConfidence >= 0.7 ? 'bg-gradient-to-r from-amber-500 to-orange-400' :
                        'bg-gradient-to-r from-rose-500 to-pink-400'
                      }`}
                      style={{ width: `${result.overallConfidence * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </ThreeDCard>
        </div>

        {/* MIDDLE COLUMN: Data & AI Chat */}
        <div className="xl:col-span-8 space-y-8">
          <ThreeDCard>
            <div className={`rounded-3xl border shadow-2xl overflow-hidden glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
              <div className={`px-8 py-6 flex justify-between items-center border-b ${dm ? 'border-slate-700/50 bg-slate-900/30' : 'border-slate-100 bg-slate-50/30'}`}>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 text-emerald-500 flex items-center justify-center shadow-lg border border-emerald-500/20">
                    <i className="fas fa-database text-lg"></i>
                  </div>
                  <div>
                    <h3 className={`font-black text-lg ${dm ? 'text-white' : 'text-slate-800'}`}>Intelligence Schema</h3>
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Cognitive Extraction Results</p>
                  </div>
                </div>
              </div>
              <div className={`grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x ${dm ? 'divide-slate-700/50' : 'divide-slate-100'}`}>
                {(isEditing ? editedEntities : result.entities).map((entity, idx) => (
                  <div key={idx} className={`px-8 py-5 border-b transition-all ${dm ? 'border-slate-700/50 hover:bg-white/5' : 'border-slate-100 hover:bg-slate-50/50'}`}>
                    <div className="flex justify-between items-start mb-2">
                      <p className={`text-[10px] font-black uppercase tracking-widest ${dm ? 'text-slate-400' : 'text-slate-400'}`}>{entity.field}</p>
                      <div className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                        entity.confidence > 0.9 ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 
                        entity.confidence > 0.7 ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' : 
                        'bg-rose-500/10 border-rose-500/20 text-rose-500'
                      }`}>
                        {(entity.confidence * 100).toFixed(0)}% CONF
                      </div>
                    </div>
                    {isEditing ? (
                      <input 
                        type="text" 
                        value={Array.isArray(entity.value) ? entity.value.join(', ') : entity.value} 
                        onChange={(e) => handleEntityChange(idx, e.target.value)}
                        className={`w-full text-base font-bold bg-transparent outline-none border-b-2 border-purple-500/30 focus:border-purple-500 transition-colors py-1 ${dm ? 'text-white' : 'text-slate-800'}`}
                      />
                    ) : (
                      <p className={`font-bold text-base ${dm ? 'text-cyan-400' : 'text-purple-600'}`}>
                        {Array.isArray(entity.value) ? entity.value.join(', ') : entity.value}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {result.editHistory && result.editHistory.length > 0 && (
                <div className={`border-t px-8 py-6 ${dm ? 'border-slate-700/50 bg-slate-900/50' : 'border-slate-100 bg-slate-50/50'}`}>
                  <h4 className="text-[10px] font-black uppercase tracking-[0.2em] mb-4 text-slate-400 flex items-center gap-2">
                    <i className="fas fa-history text-purple-400"></i> Audit Trail
                  </h4>
                  <div className="space-y-3">
                    {result.editHistory.map((edit, idx) => (
                      <div key={idx} className={`p-4 rounded-2xl border glass-panel flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm transition-all hover:scale-[1.01] ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
                        <div className="flex flex-col">
                          <span className="font-black text-[10px] uppercase text-purple-500 mb-1">{edit.field}</span>
                          <div className="flex items-center gap-3 font-mono text-xs">
                            <span className="text-rose-500/70 line-through opacity-50">{String(edit.oldValue)}</span>
                            <i className="fas fa-long-arrow-right text-slate-400"></i>
                            <span className="text-emerald-500 font-bold">{String(edit.newValue)}</span>
                          </div>
                        </div>
                        <span className="text-[10px] font-black text-slate-500 bg-slate-500/5 px-3 py-1 rounded-full">
                          {new Date(edit.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </ThreeDCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <ThreeDCard>
              <div className={`rounded-3xl border shadow-2xl flex flex-col h-full glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
                <div className={`px-8 py-6 flex justify-between items-center border-b ${dm ? 'border-slate-700/50' : 'border-slate-100'}`}>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 text-purple-500 flex items-center justify-center border border-purple-500/20 shadow-lg shadow-purple-500/5">
                      <i className="fas fa-shield-halved text-lg"></i>
                    </div>
                    <h3 className={`font-black text-lg ${dm ? 'text-white' : 'text-slate-800'}`}>Verification</h3>
                  </div>
                </div>
                <div className="p-8 space-y-8 flex-1 overflow-y-auto max-h-[500px]">
                  {result.verificationResults.map((check) => {
                    const config = getMethodConfig(check.method);
                    return (
                      <div key={check.id} className="relative pl-10 group">
                        <div className={`absolute left-0 top-1 w-7 h-7 rounded-full flex items-center justify-center text-xs shadow-xl z-10 transition-transform group-hover:scale-110 ${
                          check.status === 'passed' ? 'bg-emerald-500 text-white shadow-emerald-500/20' : 
                          check.status === 'warning' ? 'bg-amber-500 text-white shadow-amber-500/20' : 
                          'bg-rose-500 text-white shadow-rose-500/20'
                        }`}>
                          <i className={`fas ${check.status === 'passed' ? 'fa-check' : check.status === 'warning' ? 'fa-exclamation' : 'fa-x'}`}></i>
                        </div>
                        <div className={`absolute left-[13px] top-8 bottom-[-32px] w-0.5 ${dm ? 'bg-slate-800' : 'bg-slate-100'} group-last:hidden`}></div>
                        
                        <div className="mb-2 flex items-center gap-3">
                          <span className={`text-[10px] font-black uppercase tracking-widest ${dm ? 'text-white' : 'text-slate-900'}`}>{check.type}</span>
                          <span className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase border glass-panel transition-colors ${config.style}`}>
                            {config.label}
                          </span>
                        </div>
                        <p className={`text-sm font-semibold leading-relaxed mb-3 ${dm ? 'text-slate-400' : 'text-slate-600'}`}>{check.message}</p>
                        {check.details && (
                          <div className={`p-4 rounded-2xl text-[11px] font-mono leading-relaxed border glass-panel ${dm ? 'bg-slate-950/50 border-slate-700/30 text-cyan-300' : 'bg-purple-500/5 border-purple-500/10 text-purple-700'}`}>
                            <i className="fas fa-microchip text-purple-500 mr-2 opacity-50"></i>
                            {check.details}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </ThreeDCard>

            <ThreeDCard>
              <div className={`rounded-3xl border shadow-2xl flex flex-col h-full glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
                <div className={`px-8 py-6 flex justify-between items-center border-b ${dm ? 'border-slate-700/50 bg-slate-900/30' : 'border-slate-100 bg-slate-50/30'}`}>
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center border border-purple-500/20 shadow-lg shadow-purple-500/5">
                      <i className="fas fa-wand-magic-sparkles text-lg"></i>
                    </div>
                    <div>
                      <h3 className={`font-black text-lg ${dm ? 'text-white' : 'text-slate-800'}`}>AI Assistant</h3>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Cognitive Dialogue</p>
                    </div>
                  </div>
                </div>

                <div className="flex-1 p-6 overflow-y-auto space-y-6 min-h-[400px]">
                  {chatHistory.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] rounded-2xl px-5 py-3 text-sm font-bold shadow-2xl transition-all hover:scale-[1.02] ${
                        msg.role === 'user' 
                          ? 'bg-gradient-to-br from-cyan-500 via-purple-500 to-pink-500 text-white rounded-tr-none' 
                          : 'glass-panel border-white/10 text-slate-300 rounded-tl-none'
                      }`}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  {isChatLoading && (
                    <div className="flex justify-start">
                      <div className="glass-panel border-white/10 px-5 py-3 rounded-2xl rounded-tl-none text-xs font-bold text-slate-400 flex items-center gap-3">
                        <div className="flex gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-[bounce_1s_infinite_0ms]"></div>
                          <div className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-[bounce_1s_infinite_200ms]"></div>
                          <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-[bounce_1s_infinite_400ms]"></div>
                        </div>
                        Synthesizing...
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className={`p-6 border-t ${dm ? 'border-slate-700/50 bg-slate-900/30' : 'border-white bg-slate-50/50'}`}>
                  <div className="relative group">
                    <input 
                      type="text" 
                      value={chatMessage}
                      onChange={(e) => setChatMessage(e.target.value)}
                      onKeyDown={(e) => { if(e.key === 'Enter') handleSendChat() }}
                      placeholder="Query this document..."
                      className={`w-full py-4 pl-6 pr-14 rounded-2xl border outline-none text-sm font-bold transition-all focus:ring-4 focus:ring-purple-500/10 shadow-inner ${
                        dm ? 'bg-slate-950/50 border-slate-700 text-white placeholder:text-slate-600' : 'bg-white border-slate-100 text-slate-800'
                      }`}
                    />
                    <button 
                      onClick={handleSendChat}
                      disabled={!chatMessage.trim() || isChatLoading}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white flex items-center justify-center transition-all hover:from-purple-600 hover:to-pink-600 shadow-lg shadow-purple-500/50 disabled:opacity-50 active:scale-95"
                    >
                      <i className="fas fa-paper-plane text-xs"></i>
                    </button>
                  </div>
                </div>
              </div>
            </ThreeDCard>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultView;
