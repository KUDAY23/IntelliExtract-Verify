
import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { ProcessResult, DataType } from '../types';
import ThreeDCard from './ThreeDCard';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  LineElement,
  LineController,
  PointElement,
  Filler,
  Title,
  DoughnutController,
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  LineElement,
  LineController,
  PointElement,
  Filler,
  Title,
  DoughnutController,
);

interface DashboardProps {
  history: ProcessResult[];
  onSelect: (result: ProcessResult) => void;
  onNew: () => void;
  onDelete?: (id: string) => void;
  onClearAll?: () => void;
  onCompare?: (docs: ProcessResult[]) => void;
  darkMode?: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({ history, onSelect, onNew, onDelete, onClearAll, onCompare, darkMode: dm = false }) => {
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  
  // Batch Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const downloadFile = (content: string, fileName: string, contentType: string) => {
    const a = document.createElement('a');
    const file = new Blob([content], { type: contentType });
    a.href = URL.createObjectURL(file);
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportAllJSON = () => {
    const dataToExport = history.filter(h => selectedIds.length > 0 ? selectedIds.includes(h.id) : true);
    if (dataToExport.length === 0) return;
    const dataStr = JSON.stringify(dataToExport, null, 2);
    downloadFile(dataStr, `extractions_${selectedIds.length > 0 ? 'selected' : 'all'}.json`, 'application/json');
    setShowExportMenu(false);
    setSelectedIds([]); // clear selection
  };

  const getWideRows = () => {
    const dataToExport = history.filter(h => selectedIds.length > 0 ? selectedIds.includes(h.id) : true);
    if (dataToExport.length === 0) return { rows: [], fields: [] };

    // Collect all unique entity field names across documents
    const fieldSet = new Set<string>();
    dataToExport.forEach(r => r.entities.forEach(e => fieldSet.add(e.field)));
    const fields = Array.from(fieldSet);

    const rows = dataToExport.map(result => {
      const row: Record<string, string> = {
        'Process ID': result.id,
        'Data Type': result.dataType,
        'Timestamp': new Date(result.timestamp).toLocaleString(),
        'Overall Confidence': `${(result.overallConfidence * 100).toFixed(1)}%`,
        'Verification Status': result.verificationResults.some(v => v.status === 'failed') ? 'Failed'
          : result.verificationResults.some(v => v.status === 'warning') ? 'Warning' : 'Passed',
      };
      fields.forEach(f => { row[f] = ''; });
      result.entities.forEach(e => {
        row[e.field] = Array.isArray(e.value) ? e.value.join('; ') : String(e.value);
      });
      return row;
    });
    return { rows, fields };
  };

  const exportAllCSV = () => {
    const { rows, fields } = getWideRows();
    if (rows.length === 0) return;
    const headers = ['Process ID', 'Data Type', 'Timestamp', 'Overall Confidence', 'Verification Status', ...fields];
    const csvContent = [
      headers.map(h => `"${h}"`).join(','),
      ...rows.map(row => headers.map(h => `"${String(row[h] || '').replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    const tag = selectedIds.length > 0 ? 'selected' : 'all';
    downloadFile(csvContent, `extractions_${tag}_${new Date().toISOString().slice(0,10)}.csv`, 'text/csv');
    setShowExportMenu(false);
    setSelectedIds([]);
  };

  const exportAllExcel = () => {
    const { rows } = getWideRows();
    if (rows.length === 0) return;
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Extractions');
    const tag = selectedIds.length > 0 ? 'selected' : 'all';
    XLSX.writeFile(wb, `extractions_${tag}_${new Date().toISOString().slice(0,10)}.xlsx`);
    setShowExportMenu(false);
    setSelectedIds([]);
  };

  // Filter logic
  const filteredHistory = history.filter(item => {
    const matchesSearch = searchQuery === '' || 
      item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.dataType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.entities.some(e => 
        e.field.toLowerCase().includes(searchQuery.toLowerCase()) || 
        String(e.value).toLowerCase().includes(searchQuery.toLowerCase())
      );
    
    const matchesType = filterType === 'all' || item.dataType === filterType;
    
    const getStatus = (h: ProcessResult) => {
      if (h.verificationResults.some(v => v.status === 'failed')) return 'failed';
      if (h.verificationResults.some(v => v.status === 'warning')) return 'warning';
      return 'passed';
    };
    const matchesStatus = filterStatus === 'all' || getStatus(item) === filterStatus;

    return matchesSearch && matchesType && matchesStatus;
  });

  const stats = {
    total: history.length,
    passed: history.filter(h => h.verificationResults.every(v => v.status === 'passed')).length,
    warning: history.filter(h => 
      !h.verificationResults.some(v => v.status === 'failed') && 
      h.verificationResults.some(v => v.status === 'warning')
    ).length,
    failed: history.filter(h => h.verificationResults.some(v => v.status === 'failed')).length,
  };

  const statusData = {
    labels: ['Passed', 'Warnings', 'Failed'],
    datasets: [{
      data: [stats.passed, stats.warning, stats.failed],
      backgroundColor: ['#06b6d4', '#fbbf24', '#f472b6'],
      borderWidth: 0,
      hoverOffset: 10
    }]
  };

  const typeDistribution = Object.values(DataType).map(type => ({
    type,
    count: history.filter(h => h.dataType === type).length
  }));

  const typeData = {
    labels: typeDistribution.map(t => t.type),
    datasets: [{
      label: 'Tasks by Category',
      data: typeDistribution.map(t => t.count),
      backgroundColor: ['#06b6d4', '#a855f7', '#f472b6', '#fbbf24', '#34d399', '#f97316', '#818cf8'],
      borderRadius: 8,
    }]
  };

  const confidenceTrendData = {
    labels: history.slice().reverse().map(h => new Date(h.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})),
    datasets: [{
      label: 'Confidence (%)',
      data: history.slice().reverse().map(h => h.overallConfidence * 100),
      borderColor: '#a855f7',
      backgroundColor: 'rgba(168, 85, 247, 0.15)',
      borderWidth: 3,
      fill: true,
      tension: 0.4,
      pointBackgroundColor: '#f472b6',
      pointBorderColor: '#a855f7',
      pointHoverBackgroundColor: '#06b6d4',
    }]
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) setSelectedIds(filteredHistory.map(h => h.id));
    else setSelectedIds([]);
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className={`text-2xl font-bold ${dm ? 'text-white' : 'text-slate-800'}`}>Processing Dashboard</h1>
          <p className="text-sm font-bold bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">Real-time verification analytics & history</p>
        </div>
        <div className="flex gap-3 relative flex-wrap">
          {history.length > 0 && (
            <button 
              onClick={() => setShowClearConfirm(true)}
              className={`flex items-center gap-2 border px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm hover:shadow-lg ${dm ? 'bg-slate-800 border-slate-700 text-rose-400 hover:bg-rose-900/30 hover:shadow-rose-500/10' : 'bg-white/80 border-slate-200 text-rose-500 hover:bg-rose-50 hover:shadow-rose-200/50'}`}
            >
              <i className="fas fa-trash-can"></i>
              Clear All
            </button>
          )}

          <button 
            onClick={() => setShowExportMenu(!showExportMenu)}
            disabled={history.length === 0}
            className={`flex items-center gap-2 border px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-sm hover:shadow-lg ${history.length === 0 ? 'opacity-50 cursor-not-allowed' : ''} ${selectedIds.length > 0 ? 'bg-gradient-to-r from-cyan-500 to-purple-500 border-transparent text-white shadow-purple-200' : (dm ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white/80 border-slate-200 text-slate-700 hover:bg-slate-50')}`}
          >
            <i className={`fas fa-download ${selectedIds.length > 0 ? 'text-white/80' : 'text-purple-500'}`}></i>
            {selectedIds.length > 0 ? `Export Selected (${selectedIds.length})` : 'Export All'}
            <i className={`fas fa-chevron-down text-[10px] transition-transform ${showExportMenu ? 'rotate-180' : ''}`}></i>
          </button>

          {selectedIds.length === 2 && onCompare && (
            <button 
              onClick={() => onCompare(history.filter(h => selectedIds.includes(h.id)))}
              className="bg-gradient-to-r from-cyan-500 to-emerald-500 hover:from-cyan-600 hover:to-emerald-600 text-white px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 font-bold shadow-lg shadow-cyan-200 active:scale-95"
            >
              <i className="fas fa-arrows-left-right"></i>
              Compare
            </button>
          )}

          {showExportMenu && history.length > 0 && (
            <div className={`absolute right-[120px] top-full mt-2 w-56 border rounded-xl shadow-xl z-50 py-2 animate-fadeIn ${dm ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
              <button onClick={exportAllJSON} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 font-bold ${dm ? 'text-slate-300 hover:bg-cyan-900/30 hover:text-cyan-400' : 'text-slate-700 hover:bg-cyan-50 hover:text-cyan-600'}`}>
                <i className="fas fa-file-code w-4 text-center text-cyan-500"></i>
                Download JSON
              </button>
              <button onClick={exportAllExcel} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 font-bold ${dm ? 'text-slate-300 hover:bg-emerald-900/30 hover:text-emerald-400' : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-600'}`}>
                <i className="fas fa-file-excel w-4 text-center text-emerald-500"></i>
                Download Excel (.xlsx)
              </button>
              <button onClick={exportAllCSV} className={`w-full text-left px-4 py-2 text-sm flex items-center gap-3 font-bold ${dm ? 'text-slate-300 hover:bg-purple-900/30 hover:text-purple-400' : 'text-slate-700 hover:bg-purple-50 hover:text-purple-600'}`}>
                <i className="fas fa-file-csv w-4 text-center text-purple-500"></i>
                Download CSV
              </button>
            </div>
          )}

          <button 
            onClick={onNew}
            className={`bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white px-6 py-2.5 rounded-xl transition-all flex items-center gap-2 font-bold shadow-lg shadow-purple-200 active:scale-95`}
          >
            <i className="fas fa-plus"></i>
            New Task
          </button>
        </div>
      </div>

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[90] flex items-center justify-center" onClick={() => setShowClearConfirm(false)}>
          <div className={`p-8 rounded-2xl shadow-2xl max-w-sm w-full mx-4 ${dm ? 'bg-slate-800' : 'bg-white'}`} onClick={e => e.stopPropagation()}>
            <div className="w-12 h-12 bg-rose-100 rounded-xl flex items-center justify-center mb-4 mx-auto">
              <i className="fas fa-triangle-exclamation text-rose-500 text-xl"></i>
            </div>
            <h3 className={`text-lg font-bold text-center mb-2 ${dm ? 'text-white' : 'text-slate-800'}`}>Clear All History?</h3>
            <p className={`text-sm text-center mb-6 ${dm ? 'text-slate-400' : 'text-slate-500'}`}>This will permanently delete all {history.length} processed records. This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setShowClearConfirm(false)} className={`flex-1 py-2.5 rounded-xl font-bold text-sm border ${dm ? 'border-slate-700 text-slate-300 hover:bg-slate-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>Cancel</button>
              <button onClick={() => { onClearAll?.(); setShowClearConfirm(false); setSelectedIds([]); }} className="flex-1 py-2.5 rounded-xl font-bold text-sm bg-rose-500 text-white hover:bg-rose-600">Delete All</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'Total Tasks', value: stats.total, icon: 'fa-file-alt', color: 'bg-gradient-to-br from-cyan-100 to-blue-100 text-cyan-600', shadow: 'shadow-cyan-100' },
            { label: 'High Confidence', value: history.filter(h => h.overallConfidence > 0.85).length, icon: 'fa-gauge-high', color: 'bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-600', shadow: 'shadow-emerald-100' },
            { label: 'Need Review', value: stats.failed + stats.warning, icon: 'fa-user-clock', color: 'bg-gradient-to-br from-pink-100 to-rose-100 text-pink-600', shadow: 'shadow-pink-100' },
          ].map((stat, idx) => (
            <ThreeDCard key={idx}>
              <div className={`p-6 rounded-2xl border shadow-sm glass-panel transition-all h-full ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${stat.color}`}>
                    <i className={`fas ${stat.icon} text-xl`}></i>
                  </div>
                  <div>
                    <p className={`text-[10px] font-black uppercase tracking-widest ${dm ? 'text-slate-500' : 'text-slate-400'}`}>{stat.label}</p>
                    <p className={`text-2xl font-black font-outfit ${dm ? 'text-white' : 'text-slate-800'}`}>{stat.value}</p>
                  </div>
                </div>
              </div>
            </ThreeDCard>
          ))}

          <div className="md:col-span-3 grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className={`p-6 rounded-2xl border shadow-sm min-h-[300px] glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
              <h3 className={`text-sm font-black mb-6 flex items-center gap-3 ${dm ? 'text-white' : 'text-slate-800'}`}>
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
                  <i className="fas fa-chart-bar text-cyan-500 text-xs"></i>
                </div>
                Volume Analytics
              </h3>
              <div className="h-48">
                <Bar 
                  data={typeData} 
                  options={{ 
                    maintainAspectRatio: false, 
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, grid: { display: false }, ticks: { precision: 0 } } }
                  }} 
                />
              </div>
            </div>

            <div className={`p-6 rounded-2xl border shadow-sm min-h-[300px] glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
              <h3 className={`text-sm font-black mb-6 flex items-center gap-3 ${dm ? 'text-white' : 'text-slate-800'}`}>
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                  <i className="fas fa-chart-line text-purple-500 text-xs"></i>
                </div>
                Performance Pulse
              </h3>
              <div className="h-48">
                <Line 
                  data={confidenceTrendData} 
                  options={{ 
                    maintainAspectRatio: false, 
                    plugins: { legend: { display: false } },
                    scales: { 
                      y: { beginAtZero: true, max: 100, grid: { display: false } },
                      x: { grid: { display: false }, ticks: { maxTicksLimit: 6 } }
                    }
                  }} 
                />
              </div>
            </div>
          </div>
        </div>

        <ThreeDCard className="w-full">
          <div className={`p-8 rounded-2xl border shadow-sm flex flex-col items-center justify-center h-full glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
            <h3 className={`text-sm font-black mb-8 self-start flex items-center gap-3 ${dm ? 'text-white' : 'text-slate-800'}`}>
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 flex items-center justify-center">
                <i className="fas fa-chart-pie text-emerald-500 text-xs"></i>
              </div>
              Eco-Health
            </h3>
            <div className="w-full max-w-[180px] mb-8 relative">
              <Doughnut 
                data={statusData} 
                options={{ cutout: '75%', plugins: { legend: { display: false } } }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className={`text-2xl font-black font-outfit ${dm ? 'text-white' : 'text-slate-800'}`}>{Math.round((stats.passed / (stats.total || 1)) * 100)}%</span>
                <span className="text-[8px] font-bold uppercase tracking-widest text-emerald-500">Passed</span>
              </div>
            </div>
            <div className="w-full space-y-4">
              {[
                { label: 'Verified', val: stats.passed, color: 'bg-cyan-500' },
                { label: 'Anomalies', val: stats.warning, color: 'bg-amber-400' },
                { label: 'Critical', val: stats.failed, color: 'bg-pink-500' }
              ].map(item => (
                <div key={item.label} className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className={`w-1.5 h-1.5 rounded-full ${item.color} shadow-lg shadow-current`}></div>
                    <span className={`text-[10px] font-black uppercase tracking-widest ${dm ? 'text-slate-400' : 'text-slate-600'}`}>{item.label}</span>
                  </div>
                  <span className={`font-mono text-xs font-bold ${dm ? 'text-slate-300' : 'text-slate-600'}`}>{item.val}</span>
                </div>
              ))}
            </div>
          </div>
        </ThreeDCard>
      </div>

      {/* Search and Filter Bar */}
      <ThreeDCard className="w-full">
        <div className={`rounded-2xl border shadow-sm overflow-hidden flex flex-col glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
        <div className={`px-6 py-4 border-b flex flex-wrap items-center gap-4 ${dm ? 'border-slate-700' : 'border-slate-200'}`}>
          <div className={`flex items-center gap-2 flex-1 min-w-[200px] border rounded-lg px-3 py-2 ${dm ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'}`}>
            <i className={`fas fa-search text-xs ${dm ? 'text-slate-500' : 'text-slate-400'}`}></i>
            <input 
              type="text" 
              placeholder="Search by ID, type, or entity..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`bg-transparent outline-none text-sm font-bold flex-1 ${dm ? 'text-white placeholder-slate-600' : 'text-slate-800 placeholder-slate-400'}`}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className={`${dm ? 'text-slate-500 hover:text-slate-300' : 'text-slate-400 hover:text-slate-600'}`}>
                <i className="fas fa-xmark text-xs"></i>
              </button>
            )}
          </div>
          <select 
            value={filterType} 
            onChange={(e) => setFilterType(e.target.value)}
            className={`border rounded-lg px-3 py-2 text-sm font-bold outline-none ${dm ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
          >
            <option value="all">All Types</option>
            {Object.values(DataType).map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select 
            value={filterStatus} 
            onChange={(e) => setFilterStatus(e.target.value)}
            className={`border rounded-lg px-3 py-2 text-sm font-bold outline-none ${dm ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
          >
            <option value="all">All Status</option>
            <option value="passed">Passed</option>
            <option value="warning">Warning</option>
            <option value="failed">Failed</option>
          </select>
          {(searchQuery || filterType !== 'all' || filterStatus !== 'all') && (
            <span className={`text-[10px] font-bold ${dm ? 'text-slate-500' : 'text-slate-400'}`}>
              Showing {filteredHistory.length} of {history.length}
            </span>
          )}
        </div>

        <div className={`px-6 py-3 border-b flex justify-between items-center ${dm ? 'border-slate-700' : 'border-slate-200'}`}>
          <h2 className={`font-bold flex items-center gap-2 ${dm ? 'text-white' : 'text-slate-800'}`}>
            <i className={`fas fa-clock-rotate-left ${dm ? 'text-slate-500' : 'text-slate-400'}`}></i>
            Recent Processing History
          </h2>
          <span className="text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-sm">Live View</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className={dm ? 'bg-slate-900/50' : 'bg-slate-50/50'}>
                <th className={`px-6 py-4 w-12 text-center`}>
                  <input 
                    type="checkbox" 
                    onChange={handleSelectAll}
                    checked={filteredHistory.length > 0 && selectedIds.length === filteredHistory.length}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                </th>
                <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest ${dm ? 'text-slate-500' : 'text-slate-400'}`}>ID</th>
                <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest ${dm ? 'text-slate-500' : 'text-slate-400'}`}>Source Category</th>
                <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest ${dm ? 'text-slate-500' : 'text-slate-400'}`}>Extraction Quality</th>
                <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest ${dm ? 'text-slate-500' : 'text-slate-400'}`}>Verification</th>
                <th className={`px-6 py-4 text-[10px] font-black uppercase tracking-widest text-right ${dm ? 'text-slate-500' : 'text-slate-400'}`}>Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${dm ? 'divide-slate-700' : 'divide-slate-100'}`}>
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className={`px-6 py-16 text-center italic ${dm ? 'text-slate-600' : 'text-slate-400'}`}>
                    <div className="mb-2"><i className="fas fa-inbox text-3xl"></i></div>
                    {history.length === 0 ? 'Queue empty. No processing records found.' : 'No results match your filters.'}
                  </td>
                </tr>
              ) : (
                filteredHistory.map((item) => (
                  <tr key={item.id} className={`transition-colors group ${selectedIds.includes(item.id) ? (dm ? 'bg-purple-900/40' : 'bg-purple-50/60') : (dm ? 'hover:bg-purple-900/20' : 'hover:bg-purple-50/30')}`}>
                    <td className={`px-6 py-4 text-center cursor-pointer`} onClick={() => handleSelectOne(item.id)}>
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(item.id)}
                        onChange={() => handleSelectOne(item.id)}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 pointer-events-none"
                      />
                    </td>
                    <td className={`px-6 py-4 font-mono text-xs ${dm ? 'text-slate-500' : 'text-slate-500'}`}>#{item.id}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 border rounded-lg text-[10px] font-black uppercase tracking-tight ${dm ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'}`}>
                        {item.dataType}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-20 h-2 rounded-full overflow-hidden ${dm ? 'bg-slate-700' : 'bg-slate-100'}`}>
                          <div 
                            className={`h-full rounded-full transition-all ${item.overallConfidence > 0.8 ? 'bg-gradient-to-r from-cyan-500 to-emerald-500' : 'bg-gradient-to-r from-amber-400 to-orange-500'}`}
                            style={{ width: `${item.overallConfidence * 100}%` }}
                          />
                        </div>
                        <span className={`text-[10px] font-black ${dm ? 'text-slate-400' : 'text-slate-600'}`}>{(item.overallConfidence * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {item.verificationResults.some(v => v.status === 'failed') ? (
                        <span className="text-rose-600 text-[10px] font-black uppercase flex items-center gap-1.5">
                          <i className="fas fa-circle-xmark"></i> Failed
                        </span>
                      ) : item.verificationResults.some(v => v.status === 'warning') ? (
                        <span className="text-amber-600 text-[10px] font-black uppercase flex items-center gap-1.5">
                          <i className="fas fa-circle-exclamation"></i> Warning
                        </span>
                      ) : (
                        <span className="text-emerald-600 text-[10px] font-black uppercase flex items-center gap-1.5">
                          <i className="fas fa-circle-check"></i> Passed
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => onSelect(item)}
                          className={`border px-4 py-1.5 rounded-lg text-[10px] font-black uppercase hover:bg-gradient-to-r hover:from-purple-500 hover:to-pink-500 hover:text-white hover:border-transparent transition-all shadow-sm ${dm ? 'bg-slate-900 border-slate-700 text-purple-400' : 'bg-white border-slate-200 text-purple-600'}`}
                        >
                          Inspect
                        </button>
                        {onDelete && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                            className={`border px-2.5 py-1.5 rounded-lg text-[10px] font-black transition-all shadow-sm opacity-0 group-hover:opacity-100 ${dm ? 'bg-slate-900 border-slate-700 text-rose-400 hover:bg-rose-900/30' : 'bg-white border-slate-200 text-rose-400 hover:bg-rose-50'}`}
                          >
                            <i className="fas fa-trash-can"></i>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </ThreeDCard>
  </div>
  );
};

export default Dashboard;
