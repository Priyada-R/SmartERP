'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { signIn, signUp, isSupabaseConfigured } from '../../utils/supabase';
import { useTheme } from '../../components/ThemeProvider';
import { useKeyboard } from '../../components/keyboard/KeyboardContext';
import useKeyboardShortcuts from '../../components/keyboard/useKeyboardShortcuts';
import { Sun, Moon, Lock, Mail, Server, Shield, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  
  const { pushContext, popContext } = useKeyboard();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Set form context
  useEffect(() => {
    pushContext('FORM');
    return () => popContext('FORM');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Check if user already logged in
    const checkSession = () => {
      const session = localStorage.getItem('demo_session');
      if (session) {
        router.push('/dashboard');
      }
    };
    checkSession();
  }, [router]);

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      if (isSignUp) {
        const user = await signUp(email, password);
        setSuccess('Signup successful! You can now log in.');
        setIsSignUp(false);
      } else {
        const user = await signIn(email, password);
        if (user) {
          localStorage.setItem('demo_session', JSON.stringify(user));
          router.push('/dashboard');
        }
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Keyboard save shortcut
  useKeyboardShortcuts([
    {
      id: 'login-submit',
      shortcut: 'Ctrl+Enter',
      description: 'Submit Login Form',
      context: 'FORM',
      handler: () => {
        handleSubmit();
      }
    }
  ], [email, password, isSignUp]);

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 transition-colors duration-300">
      
      {/* Background Decorative Gradients */}
      <div className="absolute top-0 -left-4 w-96 h-96 bg-brand-light/20 rounded-full blur-3xl filter opacity-70 mix-blend-multiply animate-blob"></div>
      <div className="absolute bottom-10 -right-4 w-96 h-96 bg-gold-500/10 rounded-full blur-3xl filter opacity-70 mix-blend-multiply animate-blob animation-delay-2000"></div>

      {/* Top Bar with Night Mode Switcher */}
      <div className="absolute top-6 right-6">
        <button
          onClick={toggleTheme}
          className="p-3 rounded-xl bg-white/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 backdrop-blur-md shadow-sm hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-all"
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
        >
          {theme === 'light' ? <Moon className="w-5 h-5 text-slate-800" /> : <Sun className="w-5 h-5 text-gold-500" />}
        </button>
      </div>

      <div className="w-full max-w-md p-8 sm:p-10 z-10">
        {/* Logo and Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex p-3 bg-gradient-to-tr from-brand-light to-gold-500 rounded-2xl shadow-lg shadow-brand-light/10 dark:shadow-brand-light/5 mb-4">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
            Smart<span className="text-brand-light dark:text-brand-dark">ERP</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Elegant Tally-inspired Cloud Accounting
          </p>
        </div>

        {/* Info card if in Demo Mode */}
        {!isSupabaseConfigured && (
          <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs flex items-start gap-3">
            <Server className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <span className="font-semibold block mb-1">Local Demo Mode</span>
              Supabase credentials not configured yet. You can sign in using any credentials (e.g., <code className="bg-amber-500/20 px-1 rounded">demo@smarterp.com</code> / <code className="bg-amber-500/20 px-1 rounded">demo123</code>).
            </div>
          </div>
        )}

        {/* Login Card */}
        <div className="glass p-8 rounded-3xl shadow-xl shadow-slate-100/50 dark:shadow-black/40 border border-slate-200/50 dark:border-slate-800/50">
          <h2 className="text-xl font-semibold mb-6">
            {isSignUp ? 'Create your Account' : 'Welcome Back'}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-400 dark:text-slate-500" />
                <input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-brand-light/50 focus:border-brand-light focus:outline-none transition-all text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 h-5 w-5 text-slate-400 dark:text-slate-500" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-brand-light/50 focus:border-brand-light focus:outline-none transition-all text-sm"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs">
                {error}
              </div>
            )}

            {success && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-brand-light to-blue-600 hover:from-brand-light hover:to-blue-700 text-white font-medium rounded-xl transition-all shadow-md shadow-brand-light/10 dark:shadow-brand-light/5 text-sm hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : isSignUp ? (
                'Create Account'
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* Toggle Login/Signup */}
          <div className="text-center mt-6">
            <button
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-xs text-brand-light hover:text-blue-600 dark:text-brand-dark dark:hover:text-blue-400 font-semibold"
            >
              {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Create one"}
            </button>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 dark:text-slate-600 mt-8 flex items-center justify-center gap-2">
          <Shield className="w-3.5 h-3.5" /> Secure and Encrypted Platform
        </p>
      </div>
    </div>
  );
}
