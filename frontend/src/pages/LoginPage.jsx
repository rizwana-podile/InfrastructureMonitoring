import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowRight, ShieldAlert, Cpu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setLoading(true);
    setError('');
    try {
      await login(demoEmail, demoPassword);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0B0F19] text-slate-100 relative overflow-hidden">
      {/* Background Decorative Gradients */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 shadow-xl shadow-cyan-500/20 mb-3">
            <ShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Infra<span className="text-cyan-400">Watch</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-medium tracking-wide">
            Monitor. Detect. Analyze. Respond.
          </p>
        </div>

        {/* Login Box */}
        <div className="rounded-3xl border border-slate-800 bg-slate-900/80 backdrop-blur-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div>
            <h2 className="text-lg font-bold text-white">Observability Portal Access</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Enter your DevOps credentials to access the infrastructure console
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-bold text-rose-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@infrawatch.io"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-800 bg-slate-950 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs shadow-lg shadow-cyan-500/20 transition-all disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In to InfraWatch'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Login Demo Accounts */}
          <div className="pt-4 border-t border-slate-800/80">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 text-center mb-2.5">
              Quick One-Click Demo Logins
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin@infrawatch.io', 'Admin@123')}
                className="p-2 rounded-xl border border-slate-800 bg-slate-950 hover:border-cyan-500/50 text-center transition-all group"
              >
                <div className="text-[11px] font-bold text-white group-hover:text-cyan-400">Admin</div>
                <div className="text-[9px] text-slate-500 font-mono">Full Access</div>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('devops@infrawatch.io', 'DevOps@123')}
                className="p-2 rounded-xl border border-slate-800 bg-slate-950 hover:border-cyan-500/50 text-center transition-all group"
              >
                <div className="text-[11px] font-bold text-white group-hover:text-cyan-400">DevOps</div>
                <div className="text-[9px] text-slate-500 font-mono">Operations</div>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('viewer@infrawatch.io', 'Viewer@123')}
                className="p-2 rounded-xl border border-slate-800 bg-slate-950 hover:border-cyan-500/50 text-center transition-all group"
              >
                <div className="text-[11px] font-bold text-white group-hover:text-cyan-400">Viewer</div>
                <div className="text-[9px] text-slate-500 font-mono">Read Only</div>
              </button>
            </div>
          </div>

          <div className="text-center text-xs text-slate-400">
            Need an account?{' '}
            <Link to="/register" className="text-cyan-400 hover:underline font-bold">
              Register here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
