
import React, { useState } from 'react';
import { ProcessResult, VerificationCheck } from '../types';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

interface ResultViewProps {
  result: ProcessResult;
  onBack: () => void;
}

const ResultView: React.FC<ResultViewProps> = ({ result, onBack }) => {
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Calculate layer scores for visualization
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
      backgroundColor: 'rgba(99, 102, 241, 0.2)',
      borderColor: 'rgba(99, 102, 241, 1)',
      borderWidth: 2,
      pointBackgroundColor: 'rgba(99, 102, 241, 1)',
      pointBorderColor: '#fff',
    }]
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

  const exportCSV = () => {
    let csvContent = "SECTION,FIELD/TYPE,VALUE/STATUS,CONFIDENCE/MESSAGE\n";
    result.entities.forEach(e => {
      const val = Array.isArray(e.value) ? e.value.join('; ') : e.value;
      csvContent += `ENTITY,"${e.field}","${String(val).replace(/"/g, '""')}",${(e.confidence * 100).toFixed(1)}%\n`;
    });
    result.verificationResults.forEach(v => {
      csvContent += `VERIFICATION,"${v.type}","${v.status}","${v.message.replace(/"/g, '""')}"\n`;
    });
    downloadFile(csvContent, `extraction_${result.id}.csv`, 'text/csv');
    setShowExportMenu(false);
  };

  const getCheckIcon = (type: VerificationCheck['type']) => {
    switch (type) {
      case 'Syntactic': return 'fa-signature';
      case 'Semantic': return 'fa-brain';
      case 'Contextual': return 'fa-diagram-project';
      case 'Completeness': return 'fa-list-check';
      case 'Authenticity': return 'fa-shield-halved';
      default: return 'fa-check';
    }
  };

  const getMethodConfig = (method: VerificationCheck['method']) => {
    switch (method) {
      case 'Rule-based': 
        return {
          style: 'bg-slate-100 text-slate-600 border-slate-200',
          label: 'Rule Engine Evaluation',
          icon: 'fa-code',
          desc: 'Syntactic regex & pattern matching'
        };
      case 'NLP-based': 
        return {
          style: 'bg-purple-50 text-purple-600 border-purple-100',
          label: 'Semantic Intelligence Finding',
          icon: 'fa-language',
          desc: 'LLM meaning & intent analysis'
        };
      case 'ML-assisted': 
        return {
          style: 'bg-indigo-50 text-indigo-600 border-indigo-100',
          label: 'Neural Anomaly Detection',
          icon: 'fa-brain-circuit',
          desc: 'Statistical deviation & logical auditing'
        };
      default: 
        return {
          style: 'bg-slate-50 text-slate-500 border-slate-100',
          label: 'Generic Check',
          icon: 'fa-check',
          desc: 'System validation'
        };
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      <div className="flex items-center justify-between">
        <button 
          onClick={onBack}
          className="text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-2 group font-bold"
        >
          <i className="fas fa-arrow-left group-hover:-translate-x-1 transition-transform"></i>
          Back to Dashboard
        </button>
        <div className="flex gap-2 relative">
          <button 
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
          >
            <i className="fas fa-download text-indigo-600"></i>
            Export Data
            <i className={`fas fa-chevron-down text-[10px] transition-transform ${showExportMenu ? 'rotate-180' : ''}`}></i>
          </button>

          {showExportMenu && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-2 animate-fadeIn">
              <button onClick={exportJSON} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 flex items-center gap-3 font-bold">
                <i className="fas fa-file-code w-4 text-center"></i>
                Download JSON
              </button>
              <button onClick={exportCSV} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 flex items-center gap-3 font-bold">
                <i className="fas fa-file-csv w-4 text-center"></i>
                Download CSV
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2 text-lg">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                <i className="fas fa-info-circle text-indigo-500 text-sm"></i>
              </div>
              Inspection Meta
            </h3>
            <div className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Process ID</p>
                <p className="font-mono text-sm text-slate-800">#{result.id}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Category</p>
                  <p className="font-bold text-slate-800 text-sm">{result.dataType}</p>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Confidence</p>
                  <p className="font-bold text-indigo-600 text-sm">{(result.overallConfidence * 100).toFixed(1)}%</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
              <i className="fas fa-chart-line text-indigo-500"></i>
              Verification Signature
            </h3>
            <div className="h-64 flex items-center justify-center">
              <Radar 
                data={radarData}
                options={{
                  scales: { r: { beginAtZero: true, max: 100, ticks: { display: false } } },
                  plugins: { legend: { display: false } }
                }}
              />
            </div>
            <p className="text-[10px] text-slate-400 italic text-center mt-2 leading-relaxed font-bold uppercase tracking-tight">
              Relative score across intelligent verification layers
            </p>
          </div>

          <div className="bg-slate-900 p-6 rounded-2xl text-slate-300 shadow-xl overflow-hidden">
            <h3 className="font-bold text-white mb-4 text-xs uppercase tracking-widest flex items-center gap-2 opacity-60">
              <i className="fas fa-terminal text-[10px]"></i>
              Source Log Reference
            </h3>
            <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
              <pre className="text-[10px] font-mono overflow-auto max-h-40 whitespace-pre-wrap leading-relaxed opacity-90 text-indigo-300">
                {result.rawText}
              </pre>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                  <i className="fas fa-database text-emerald-500 text-sm"></i>
                </div>
                <h3 className="font-bold text-slate-800">Extracted Schema</h3>
              </div>
              <span className="text-[10px] bg-slate-100 text-slate-500 px-3 py-1 rounded-full font-black uppercase tracking-widest">
                {result.entities.length} Keys Identified
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-100">
              {result.entities.map((entity, idx) => (
                <div key={idx} className="px-6 py-4 hover:bg-slate-50/50 transition-colors border-b border-slate-100">
                  <div className="flex justify-between items-start mb-1">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{entity.field}</p>
                    <span className={`text-[10px] font-bold ${entity.confidence > 0.9 ? 'text-emerald-500' : entity.confidence > 0.7 ? 'text-amber-500' : 'text-rose-500'}`}>
                      {(entity.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                  <p className="text-slate-800 font-bold leading-tight">
                    {Array.isArray(entity.value) ? entity.value.join(', ') : entity.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 bg-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                  <i className="fas fa-shield-halved text-indigo-500 text-sm"></i>
                </div>
                <h3 className="font-bold text-slate-800">Intelligent Verification Engine</h3>
              </div>
            </div>
            <div className="p-6 space-y-8">
              {result.verificationResults.map((check) => {
                const config = getMethodConfig(check.method);
                return (
                  <div key={check.id} className="relative group pl-8">
                    {/* Status Marker */}
                    <div className={`absolute left-0 top-0 bottom-0 w-1.5 rounded-full ${
                      check.status === 'passed' ? 'bg-emerald-500' :
                      check.status === 'failed' ? 'bg-rose-500' : 'bg-amber-500'
                    }`}></div>
                    
                    <div className="flex flex-wrap items-center gap-3 mb-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs ${
                        check.status === 'passed' ? 'bg-emerald-100 text-emerald-600' :
                        check.status === 'failed' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'
                      }`}>
                        <i className={`fas ${getCheckIcon(check.type)}`}></i>
                      </div>
                      
                      <div>
                        <span className="text-[11px] font-black text-slate-800 uppercase tracking-widest block leading-none mb-1">
                          {check.type} Verification
                        </span>
                        <div className="flex items-center gap-2">
                           <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${config.style}`}>
                            {check.method}
                          </span>
                          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-tight">{config.desc}</span>
                        </div>
                      </div>

                      <div className="ml-auto flex items-center gap-2">
                         <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full ${
                          check.status === 'passed' ? 'bg-emerald-50 text-emerald-600' :
                          check.status === 'failed' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
                        }`}>
                          <i className={`fas ${check.status === 'passed' ? 'fa-circle-check' : check.status === 'failed' ? 'fa-circle-xmark' : 'fa-circle-exclamation'} mr-1.5`}></i>
                          {check.status}
                        </span>
                      </div>
                    </div>

                    <h4 className="text-slate-800 font-bold text-lg mb-4 pl-1">
                      {check.message}
                    </h4>

                    {check.details && (
                      <div className="relative overflow-hidden bg-slate-50 border border-slate-100 rounded-2xl p-5 mb-4 group-hover:border-indigo-200 transition-colors">
                        <div className="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">
                          <div className="flex items-center gap-2">
                            <i className={`fas ${config.icon} text-indigo-400 text-sm`}></i>
                            <span className="text-[11px] font-black text-slate-500 uppercase tracking-widest">{config.label}</span>
                          </div>
                          <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">Logic Audit Log</span>
                        </div>
                        
                        <p className="text-sm text-slate-700 leading-relaxed font-medium whitespace-pre-wrap">
                          {check.details}
                        </p>
                        
                        {/* Visual representation of "finding" for better aesthetics */}
                        {check.status === 'failed' && (
                          <div className="mt-3 inline-flex items-center gap-2 text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded border border-rose-100">
                             <i className="fas fa-triangle-exclamation"></i>
                             Critical Logical Outlier Detected
                          </div>
                        )}
                        {check.status === 'passed' && (
                          <div className="mt-3 inline-flex items-center gap-2 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded border border-emerald-100">
                             <i className="fas fa-check-double"></i>
                             Condition Verified Successfully
                          </div>
                        )}
                      </div>
                    )}

                    {check.sources && check.sources.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2 pl-1">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest w-full mb-1">Supporting Evidence</span>
                        {check.sources.map((source, sidx) => (
                          <a key={sidx} href={source} target="_blank" rel="noreferrer" className="text-[10px] text-indigo-600 bg-white border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-indigo-50 font-bold flex items-center gap-2 transition-all hover:shadow-sm">
                            <i className="fas fa-link text-[8px]"></i>
                            {new URL(source).hostname}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultView;
