
import React, { useState } from 'react';
import ThreeDCard from './ThreeDCard';

interface LoginProps {
  onLogin: () => void;
  darkMode: boolean;
}

const Login: React.FC<LoginProps> = ({ onLogin, darkMode: dm }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      onLogin();
    }, 1500);
  };

  return (
    <div className={`min-h-screen flex items-center justify-center p-6 relative z-10`}>
      <ThreeDCard className="w-full max-w-md">
        <div className={`p-10 rounded-3xl shadow-2xl animate-fadeIn glass-panel border ${dm ? 'border-slate-700/50' : 'border-white/50'}`}>
          <div className="text-center mb-10">
            <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 via-purple-500 to-pink-500 rounded-3xl flex items-center justify-center text-white text-3xl mx-auto shadow-2xl shadow-purple-500/30 mb-8 transform hover:rotate-12 transition-transform cursor-pointer">
              <i className="fas fa-microchip"></i>
            </div>
            <h1 className={`text-3xl font-black tracking-tight mb-2 font-outfit ${dm ? 'text-white' : 'text-slate-900'}`}>COGNITIVE CORE</h1>
            <p className="text-sm font-bold uppercase tracking-[0.2em] bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">Enterprise Intelligence Gateway</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-3">
              <label className={`block text-[10px] font-black uppercase tracking-[0.2em] ${dm ? 'text-slate-400' : 'text-slate-500'}`}>Identity Token</label>
              <div className="relative group">
                <i className={`fas fa-envelope absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${dm ? 'text-slate-500' : 'text-slate-400'} group-focus-within:text-cyan-500`}></i>
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className={`w-full pl-12 pr-4 py-4 rounded-2xl border outline-none font-bold transition-all shadow-inner ${dm ? 'bg-slate-950/50 border-slate-700 text-white focus:border-cyan-500 focus:shadow-cyan-500/10' : 'bg-slate-50 border-slate-100 text-slate-800 focus:bg-white focus:border-purple-400 focus:shadow-purple-300/10'}`}
                  placeholder="name@enterprise.ai"
                />
              </div>
            </div>

            <div className="space-y-3">
              <label className={`block text-[10px] font-black uppercase tracking-[0.2em] flex justify-between ${dm ? 'text-slate-400' : 'text-slate-500'}`}>
                Access Key
                <a href="#" className="bg-gradient-to-r from-cyan-500 to-purple-500 bg-clip-text text-transparent hover:from-pink-500 hover:to-purple-500 transition-colors uppercase tracking-widest text-[9px]">Lost Access?</a>
              </label>
              <div className="relative group">
                <i className={`fas fa-key absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${dm ? 'text-slate-500' : 'text-slate-400'} group-focus-within:text-purple-500`}></i>
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={`w-full pl-12 pr-4 py-4 rounded-2xl border outline-none font-bold transition-all shadow-inner ${dm ? 'bg-slate-950/50 border-slate-700 text-white focus:border-purple-500 focus:shadow-purple-500/10' : 'bg-slate-50 border-slate-100 text-slate-800 focus:bg-white focus:border-purple-400 focus:shadow-purple-300/10'}`}
                  placeholder="••••••••••••"
                />
              </div>
            </div>

            <div className="space-y-4 pt-4">
              <button 
                type="submit" 
                disabled={isLoading || !email || !password}
                className={`w-full py-4 rounded-2xl font-black text-sm transition-all shadow-2xl flex items-center justify-center gap-3 active:scale-95 ${
                  isLoading || !email || !password 
                    ? 'bg-slate-800 text-slate-600 cursor-not-allowed border border-slate-700' 
                    : 'bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 hover:from-cyan-600 hover:via-purple-600 hover:to-pink-600 text-white shadow-purple-500/20 hover:shadow-purple-500/40'
                }`}
              >
                {isLoading ? (
                  <><i className="fas fa-circle-notch fa-spin"></i> CALIBRATING...</>
                ) : (
                  <><i className="fas fa-bolt"></i> INITIATE SESSION</>
                )}
              </button>

              <button
                type="button"
                onClick={onLogin}
                className={`w-full py-4 rounded-2xl font-black text-xs transition-all uppercase tracking-[0.2em] border glass-panel hover:scale-[0.98] ${dm ? 'border-slate-700 text-slate-400 hover:text-cyan-400 hover:border-cyan-400/30' : 'border-slate-100 text-slate-500 hover:text-purple-600 hover:border-purple-300'}`}
              >
                Bypass Identity Check <i className="fas fa-chevron-right text-[10px] ml-2"></i>
              </button>
            </div>
          </form>
          
          <div className={`mt-12 pt-8 border-t text-center text-[10px] font-black uppercase tracking-[0.3em] ${dm ? 'border-slate-700/50 text-slate-600' : 'border-slate-100 text-slate-300'}`}>
            IntelliExtract Neural Node &bull; v1.5.0
          </div>
        </div>
      </ThreeDCard>
    </div>
  );
};

export default Login;
