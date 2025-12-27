
import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, User as UserIcon, X, ArrowRight, ShieldCheck, Grid3X3, Smartphone, RefreshCw } from 'lucide-react';
import { AuthContext } from '../context';
import { authService } from '../services/auth';
import { SavedProfile, User } from '../types';
import { cn } from '../components/UI';

// --- UI Components ---

const PinDots = ({ value }: { value: string }) => (
  <div className="flex justify-center gap-4 mb-8">
    {[0, 1, 2, 3].map((i) => (
      <div 
        key={i} 
        className={cn(
          "w-4 h-4 rounded-full transition-all duration-300 shadow-inner",
          i < value.length 
            ? 'bg-violet-500 shadow-[0_0_10px_rgba(139,92,246,0.5)] scale-110 border-transparent' 
            : 'bg-black/20 border border-white/10'
        )} 
      />
    ))}
  </div>
);

const NumPad = ({ onInput }: { onInput: (n: string) => void }) => (
  <div className="grid grid-cols-3 gap-4 max-w-[260px] mx-auto">
    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
      <button
        key={n}
        type="button"
        onClick={() => onInput(n.toString())}
        className="w-16 h-16 rounded-2xl text-xl font-medium bg-white/5 hover:bg-white/10 active:bg-white/20 active:scale-95 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)] border border-white/5 text-white transition-all backdrop-blur-md"
      >
        {n}
      </button>
    ))}
    <div />
    <button
        type="button"
        onClick={() => onInput('0')}
        className="w-16 h-16 rounded-2xl text-xl font-medium bg-white/5 hover:bg-white/10 active:bg-white/20 active:scale-95 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)] border border-white/5 text-white transition-all backdrop-blur-md"
      >
        0
    </button>
    <button
        type="button"
        onClick={() => onInput('back')}
        className="w-16 h-16 rounded-2xl flex items-center justify-center text-gray-400 hover:text-red-400 hover:bg-red-500/10 active:scale-95 transition-all"
      >
        <X size={24} />
    </button>
  </div>
);

const Input3D = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
  <div className="relative group">
     <input 
       {...props}
       className={cn(
          "w-full bg-black/30 border border-white/10 text-white placeholder-gray-500 rounded-xl px-4 py-3.5 outline-none transition-all duration-300",
          "focus:border-violet-500/50 focus:bg-black/50 focus:shadow-[0_0_20px_-5px_rgba(139,92,246,0.3)]",
          props.className
       )}
     />
     <div className="absolute bottom-0 left-2 right-2 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
  </div>
);

const Button3D = ({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button 
    {...props}
    className={cn(
      "relative w-full py-3.5 rounded-xl font-bold text-white overflow-hidden group transition-all duration-300 active:scale-[0.98]",
      "bg-gradient-to-br from-violet-600 to-indigo-600",
      "shadow-[0_4px_20px_-4px_rgba(124,58,237,0.5),inset_0_1px_0_0_rgba(255,255,255,0.2)]",
      "hover:shadow-[0_8px_25px_-4px_rgba(124,58,237,0.6),inset_0_1px_0_0_rgba(255,255,255,0.3)]",
      "disabled:opacity-50 disabled:grayscale disabled:shadow-none",
      className
    )}
  >
    <div className="relative z-10 flex items-center justify-center gap-2">{children}</div>
    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
  </button>
);

export const Login = () => {
  const { user, login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [view, setView] = useState<'QUICK_LOGIN' | 'AUTH' | 'PIN_SETUP'>('AUTH');
  const [savedUser, setSavedUser] = useState<SavedProfile | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pin, setPin] = useState('');
  const [tempUser, setTempUser] = useState<User | null>(null); 
  const [isSetupMode, setIsSetupMode] = useState(false);

  useEffect(() => {
    const saved = authService.getSavedProfile();
    if (saved) {
      setSavedUser(saved);
      setView('QUICK_LOGIN');
    }
  }, []);

  useEffect(() => {
    if (user && !isSetupMode && view !== 'QUICK_LOGIN') {
      navigate('/dashboard');
    }
  }, [user, isSetupMode, view, navigate]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    if (rememberMe) setIsSetupMode(true);

    try {
      const result = await authService.login(email.trim(), password);
      const { user: authedUser, error: authError } = result;
      if (authError) {
        setIsSetupMode(false); 
        throw new Error(authError);
      }
      if (authedUser) {
        if (rememberMe) {
          setTempUser(authedUser);
          setView('PIN_SETUP');
        } else {
          login(authedUser);
          navigate('/dashboard');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
      setLoading(true);
      try {
          await authService.loginWithGoogle();
      } catch (err: any) {
          setError(err.message);
          setLoading(false);
      }
  };

  const handlePinSetup = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.length !== 4) return;
    if (tempUser) {
      authService.saveProfile(tempUser, pin);
      setSavedUser({ ...tempUser, pin });
      setIsSetupMode(false); 
      login(tempUser);
      navigate('/dashboard');
    }
  };

  const handleQuickLogin = (inputPin: string) => {
    setPin(inputPin);
    if (inputPin.length === 4) {
      if (savedUser && savedUser.pin === inputPin) {
         login(savedUser);
         navigate('/dashboard');
      } else {
         setError('Incorrect PIN');
         setTimeout(() => setPin(''), 300);
      }
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden bg-[#0a0a0a] text-white font-sans selection:bg-violet-500/30">
        <div className="absolute inset-0 z-0">
            <div className="absolute inset-0 bg-gradient-to-br from-gray-950 via-[#050505] to-black" />
            <div className="absolute top-[-20%] right-[-10%] w-[800px] h-[800px] rounded-full bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.08),transparent_70%)] blur-[100px] pointer-events-none animate-pulse duration-[5000ms]" />
            <div className="absolute bottom-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-[radial-gradient(circle_at_center,rgba(139,92,246,0.1),transparent_70%)] blur-[80px] pointer-events-none" />
            <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] mix-blend-overlay" />
        </div>

        <div className="relative z-10 w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-700">
             <div className="relative bg-gray-900/40 backdrop-blur-2xl rounded-[32px] border border-white/10 shadow-[0_4px_80px_-20px_rgba(0,0,0,0.7)] overflow-hidden">
                <div className="p-8 md:p-10 relative">
                    {/* Logo */}
                    <div className="flex justify-center mb-8 relative group">
                        <div className="relative w-16 h-16 bg-gradient-to-br from-violet-500 to-indigo-700 rounded-2xl shadow-lg border border-white/20 flex items-center justify-center">
                            <span className="text-3xl font-black text-white">F</span>
                        </div>
                    </div>

                    {view === 'QUICK_LOGIN' && savedUser && (
                        <div className="text-center animate-in slide-in-from-right-8 duration-300">
                            <div className="relative inline-block mb-6">
                                <div className="w-20 h-20 rounded-full p-1 bg-gradient-to-br from-white/20 to-transparent mx-auto">
                                    <img src={savedUser.avatarUrl} className="w-full h-full rounded-full object-cover shadow-2xl" alt={savedUser.name} />
                                </div>
                            </div>
                            <h2 className="text-xl font-bold text-white mb-8">{savedUser.name}</h2>
                            <PinDots value={pin} />
                            <NumPad onInput={(val) => {
                                if (val === 'back') { setPin(prev => prev.slice(0, -1)); setError(''); }
                                else if (pin.length < 4) handleQuickLogin(pin + val);
                            }} />
                            <button onClick={() => setView('AUTH')} className="mt-8 text-xs font-semibold text-gray-500 hover:text-white uppercase tracking-wider">Switch Account</button>
                        </div>
                    )}

                    {view === 'AUTH' && (
                        <div className="animate-in slide-in-from-left-8 duration-300">
                             <div className="text-center mb-8">
                                <h1 className="text-xl font-bold text-white mb-1">Fizmo CRM</h1>
                                <p className="text-gray-400 text-xs tracking-wide">Enter credentials or use Google</p>
                            </div>

                            <form onSubmit={handleAuth} className="space-y-4">
                                <Input3D type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Email Address" />
                                <Input3D type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Password" />
                                
                                <div className="flex items-center gap-3 py-1">
                                    <input type="checkbox" id="remember" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} className="h-4 w-4 rounded border-white/20 bg-black/30 text-violet-600 focus:ring-violet-500" />
                                    <label htmlFor="remember" className="text-xs text-gray-400 select-none cursor-pointer">Enable PIN Login</label>
                                </div>

                                {error && <div className="text-red-400 text-xs bg-red-500/10 p-2 rounded border border-red-500/20">{error}</div>}
                                
                                <Button3D type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign In'}</Button3D>

                                <div className="relative py-2 flex items-center justify-center">
                                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5"></div></div>
                                    <span className="relative px-3 text-[10px] uppercase text-gray-500 bg-gray-900/40 font-bold">OR</span>
                                </div>

                                <button 
                                    type="button"
                                    onClick={handleGoogleLogin}
                                    className="w-full py-3 bg-white text-gray-900 rounded-xl font-bold text-sm flex items-center justify-center gap-3 hover:bg-gray-100 transition-colors shadow-lg active:scale-95"
                                >
                                    <svg width="18" height="18" viewBox="0 0 18 18"><path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" fill="#4285F4"/><path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" fill="#34A853"/><path d="M3.964 10.712c-.18-.54-.282-1.117-.282-1.712s.102-1.172.282-1.712V4.956H.957C.347 6.173 0 7.548 0 9s.347 2.827.957 4.044l3.007-2.332z" fill="#FBBC05"/><path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.956L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/></svg>
                                    Continue with Google
                                </button>
                            </form>

                            <div className="mt-8 text-center">
                                <div className="flex items-center justify-center gap-2 text-[10px] text-gray-500 uppercase tracking-widest font-bold">
                                    <Smartphone size={12} />
                                    Staff & Admin Access
                                </div>
                            </div>
                        </div>
                    )}

                    {view === 'PIN_SETUP' && (
                        <div className="text-center animate-in slide-in-from-right-8 duration-300">
                            <ShieldCheck size={40} className="text-violet-400 mx-auto mb-4" />
                            <h2 className="text-lg font-bold text-white mb-6">Create Access PIN</h2>
                            <PinDots value={pin} />
                            <NumPad onInput={(val) => {
                                if (val === 'back') setPin(prev => prev.slice(0, -1));
                                else if (pin.length < 4) setPin(prev => prev + val);
                            }} />
                            <Button3D className="mt-8" onClick={handlePinSetup} disabled={pin.length !== 4}>Finalize Setup</Button3D>
                        </div>
                    )}
                </div>
             </div>
        </div>
    </div>
  );
};
