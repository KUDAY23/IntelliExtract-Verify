
import React, { useState } from 'react';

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
    // Mock authentication delay
    setTimeout(() => {
      setIsLoading(false);
      onLogin();
    }, 1500);
  };

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-300 ${dm ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <div className={`w-full max-w-md p-8 rounded-3xl shadow-2xl border ${dm ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'} animate-fadeIn`}>
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center text-white text-2xl mx-auto shadow-lg shadow-indigo-200/50 mb-6">
            <i className="fas fa-microchip"></i>
          </div>
          <h1 className={`text-2xl font-black tracking-tight ${dm ? 'text-white' : 'text-slate-800'}`}>Welcome Back</h1>
          <p className={`text-sm mt-2 font-semibold ${dm ? 'text-slate-400' : 'text-slate-500'}`}>Sign in to IntelliExtract Verification Platform</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className={`block text-xs font-bold uppercase tracking-widest ${dm ? 'text-slate-400' : 'text-slate-500'}`}>Work Email</label>
            <div className="relative">
              <i className={`fas fa-envelope absolute left-4 top-1/2 -translate-y-1/2 ${dm ? 'text-slate-500' : 'text-slate-400'}`}></i>
              <input 
                type="email" 
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                className={`w-full pl-11 pr-4 py-3 rounded-xl border outline-none font-semibold transition-all ${dm ? 'bg-slate-900 border-slate-700 text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500' : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:bg-white'}`}
                placeholder="you@enterprise.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className={`block text-xs font-bold uppercase tracking-widest flex justify-between ${dm ? 'text-slate-400' : 'text-slate-500'}`}>
              Password
              <a href="#" className={`text-indigo-500 hover:text-indigo-400 transition-colors`}>Forgot?</a>
            </label>
            <div className="relative">
              <i className={`fas fa-lock absolute left-4 top-1/2 -translate-y-1/2 ${dm ? 'text-slate-500' : 'text-slate-400'}`}></i>
              <input 
                type="password" 
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                className={`w-full pl-11 pr-4 py-3 rounded-xl border outline-none font-semibold transition-all ${dm ? 'bg-slate-900 border-slate-700 text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500' : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:bg-white'}`}
                placeholder="••••••••"
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading || !email || !password}
            className={`w-full py-3.5 rounded-xl font-bold text-white transition-all shadow-lg flex items-center justify-center gap-3 ${
              isLoading || !email || !password ? 'bg-indigo-400 cursor-not-allowed text-white/70 shadow-none' : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-200/50 active:scale-[0.98]'
            }`}
          >
            {isLoading ? (
               <><i className="fas fa-spinner fa-spin"></i> Authenticating...</>
            ) : 'Sign In Securely'}
          </button>

          <button
            type="button"
            onClick={onLogin}
            className={`w-full py-3 rounded-xl font-bold transition-all text-sm flex items-center justify-center gap-2 ${dm ? 'text-slate-400 hover:text-white border border-slate-700 hover:bg-slate-700/50' : 'text-slate-500 hover:text-slate-800 border border-slate-200 hover:bg-slate-50'}`}
          >
            Skip for now <i className="fas fa-arrow-right text-[10px]"></i>
          </button>
        </form>
        
        <div className={`mt-8 pt-6 border-t text-center text-xs font-bold ${dm ? 'border-slate-700 text-slate-500' : 'border-slate-100 text-slate-400'}`}>
          Secure Enterprise Gateway &bull; v1.2.0
        </div>
      </div>
    </div>
  );
};

export default Login;
