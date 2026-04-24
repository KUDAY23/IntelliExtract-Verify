import ThreeDCard from './ThreeDCard';
import { ProcessResult } from '../types';

interface ComparisonViewProps {
  results: ProcessResult[];
  onBack: () => void;
  darkMode?: boolean;
}

const ComparisonView: React.FC<ComparisonViewProps> = ({ results, onBack, darkMode: dm = false }) => {
  if (results.length !== 2) return null;
  const [docA, docB] = results;

  const getAllFields = () => {
    const fields = new Set<string>();
    docA.entities.forEach(e => fields.add(e.field));
    docB.entities.forEach(e => fields.add(e.field));
    return Array.from(fields);
  };

  const getVal = (doc: ProcessResult, field: string) => {
    const entity = doc.entities.find(e => e.field === field);
    if (!entity) return null;
    return Array.isArray(entity.value) ? entity.value.join('; ') : String(entity.value);
  };

  const fields = getAllFields();

  return (
    <div className="space-y-8 animate-fadeIn pb-20 relative z-10">
      <div className="flex items-center justify-between">
        <button 
          onClick={onBack}
          className={`flex items-center gap-3 group font-black transition-all ${dm ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
        >
          <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
            <i className="fas fa-arrow-left group-hover:-translate-x-1 transition-transform"></i>
          </div>
          Back to Dashboard
        </button>
      </div>

      <ThreeDCard>
        <div className={`p-8 rounded-3xl border shadow-2xl glass-panel ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
          <h3 className={`text-lg font-black mb-8 flex items-center gap-3 uppercase tracking-widest ${dm ? 'text-white' : 'text-slate-800'}`}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 text-purple-500 flex items-center justify-center border border-purple-500/20">
              <i className="fas fa-code-compare"></i>
            </div>
            Document Intel Comparison
          </h3>

          <div className="overflow-x-auto rounded-2xl border border-white/10 shadow-inner">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={dm ? 'bg-slate-950/50' : 'bg-slate-50/50'}>
                  <th className={`p-6 border-b w-1/4 text-[10px] font-black uppercase tracking-[0.2em] ${dm ? 'border-slate-800 text-slate-500' : 'border-slate-200 text-slate-400'}`}>Target Field</th>
                  <th className={`p-6 border-b border-l w-3/8 text-xs font-mono font-bold ${dm ? 'border-slate-800 text-cyan-400' : 'border-slate-200 text-cyan-600'}`}>PRIMARY: #{docA.id}</th>
                  <th className={`p-6 border-b border-l w-3/8 text-xs font-mono font-bold ${dm ? 'border-slate-800 text-pink-400' : 'border-slate-200 text-pink-600'}`}>SECONDARY: #{docB.id}</th>
                </tr>
              </thead>
              <tbody>
                {fields.map(field => {
                  const valA = getVal(docA, field);
                  const valB = getVal(docB, field);
                  const isMatch = valA === valB && valA !== null;
                  const onlyInA = valA !== null && valB === null;
                  const onlyInB = valB !== null && valA === null;

                  const bgClass = isMatch ? (dm ? 'bg-cyan-500/5' : 'bg-cyan-50/30') 
                    : (onlyInA || onlyInB) ? (dm ? 'bg-amber-500/5' : 'bg-amber-50/30') 
                    : (dm ? 'bg-rose-500/5' : 'bg-rose-50/30');

                  return (
                    <tr key={field} className={`border-b last:border-0 transition-colors hover:bg-white/5 ${bgClass} ${dm ? 'border-slate-800/50' : 'border-slate-100'}`}>
                      <td className={`p-6 font-black text-[10px] uppercase tracking-wider ${dm ? 'text-slate-400' : 'text-slate-600'}`}>
                        {field}
                        {!isMatch && <i className={`mx-3 text-[10px] fas ${onlyInA ? 'fa-arrow-left text-amber-500' : onlyInB ? 'fa-arrow-right text-amber-500' : 'fa-not-equal text-rose-500'}`}></i>}
                      </td>
                      <td className={`p-6 border-l font-bold text-sm ${dm ? 'border-slate-800/50 text-slate-200' : 'border-slate-100 text-slate-800'}`}>
                        {valA || <span className="text-[10px] font-black uppercase opacity-20">No Data</span>}
                      </td>
                      <td className={`p-6 border-l font-bold text-sm ${dm ? 'border-slate-800/50 text-slate-200' : 'border-slate-100 text-slate-800'}`}>
                        {valB || <span className="text-[10px] font-black uppercase opacity-20">No Data</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          <div className="mt-8 p-6 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 flex flex-wrap items-center justify-between gap-6">
            <div className="flex flex-wrap items-center gap-8">
              <span className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <span className="w-4 h-4 rounded-lg bg-cyan-500 shadow-lg shadow-cyan-500/20"></span> Absolute Match
              </span>
              <span className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <span className="w-4 h-4 rounded-lg bg-rose-500 shadow-lg shadow-rose-500/20"></span> Data Variance
              </span>
              <span className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
                <span className="w-4 h-4 rounded-lg bg-amber-500 shadow-lg shadow-amber-500/20"></span> Partial Data
              </span>
            </div>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent opacity-70">
              Generated by Cognitive Core
            </div>
          </div>
        </div>
      </ThreeDCard>
    </div>
  );
};


export default ComparisonView;
