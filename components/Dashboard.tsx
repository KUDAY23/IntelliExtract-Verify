
import React from 'react';
import { ProcessResult, DataType } from '../types';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
  Title
);

interface DashboardProps {
  history: ProcessResult[];
  onSelect: (result: ProcessResult) => void;
  onNew: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ history, onSelect, onNew }) => {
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
      backgroundColor: ['#10b981', '#f59e0b', '#f43f5e'],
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
      backgroundColor: '#6366f1',
      borderRadius: 6,
    }]
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Processing Dashboard</h1>
          <p className="text-slate-500 text-sm">Real-time verification analytics & history</p>
        </div>
        <button 
          onClick={onNew}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl transition-all flex items-center gap-2 font-bold shadow-lg shadow-indigo-100 active:scale-95"
        >
          <i className="fas fa-plus"></i>
          New Processing Task
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'Total Tasks', value: stats.total, icon: 'fa-file-alt', color: 'bg-indigo-50 text-indigo-600' },
            { label: 'High Confidence', value: history.filter(h => h.overallConfidence > 0.85).length, icon: 'fa-gauge-high', color: 'bg-emerald-50 text-emerald-600' },
            { label: 'Need Review', value: stats.failed + stats.warning, icon: 'fa-user-clock', color: 'bg-rose-50 text-rose-600' },
          ].map((stat, idx) => (
            <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-xl ${stat.color}`}>
                  <i className={`fas ${stat.icon} text-xl`}></i>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
                  <p className="text-2xl font-black text-slate-800">{stat.value}</p>
                </div>
              </div>
            </div>
          ))}

          <div className="md:col-span-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm min-h-[300px]">
            <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-2">
              <i className="fas fa-chart-bar text-indigo-500"></i>
              Data Volume Distribution
            </h3>
            <div className="h-48">
              <Bar 
                data={typeData} 
                options={{ 
                  maintainAspectRatio: false, 
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true, grid: { display: false } } }
                }} 
              />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
          <h3 className="text-sm font-bold text-slate-800 mb-6 self-start flex items-center gap-2">
            <i className="fas fa-chart-pie text-indigo-500"></i>
            Verification Health
          </h3>
          <div className="w-full max-w-[200px] mb-6">
            <Doughnut 
              data={statusData} 
              options={{ cutout: '75%', plugins: { legend: { display: false } } }}
            />
          </div>
          <div className="w-full space-y-3">
            {[
              { label: 'Passed', val: stats.passed, color: 'bg-emerald-500' },
              { label: 'Warning', val: stats.warning, color: 'bg-amber-500' },
              { label: 'Failed', val: stats.failed, color: 'bg-rose-500' }
            ].map(item => (
              <div key={item.label} className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${item.color}`}></div>
                  <span className="font-bold text-slate-600 uppercase tracking-tight">{item.label}</span>
                </div>
                <span className="font-mono text-slate-400 font-bold">{item.val} items</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex justify-between items-center bg-white">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <i className="fas fa-clock-rotate-left text-slate-400"></i>
            Recent Processing History
          </h2>
          <span className="text-[10px] font-black bg-slate-100 text-slate-500 px-3 py-1 rounded-full uppercase tracking-widest">Live View</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">ID</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Source Category</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Extraction Quality</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Verification</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center text-slate-400 italic">
                    <div className="mb-2"><i className="fas fa-inbox text-3xl"></i></div>
                    Queue empty. No processing records found.
                  </td>
                </tr>
              ) : (
                history.map((item) => (
                  <tr key={item.id} className="hover:bg-indigo-50/30 transition-colors group">
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">#{item.id}</td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 bg-white border border-slate-200 text-slate-700 rounded-lg text-[10px] font-black uppercase tracking-tight">
                        {item.dataType}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-20 bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div 
                            className={`h-full ${item.overallConfidence > 0.8 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                            style={{ width: `${item.overallConfidence * 100}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-black text-slate-600">{(item.overallConfidence * 100).toFixed(0)}%</span>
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
                      <button 
                        onClick={() => onSelect(item)}
                        className="bg-white border border-slate-200 text-indigo-600 px-4 py-1.5 rounded-lg text-[10px] font-black uppercase hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-all shadow-sm"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
