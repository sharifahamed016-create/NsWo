import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff, ShieldCheck, Users, PieChart, AlertCircle, Loader2, KeyRound, Mail, Phone } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { getImageUrl } from '../lib/utils';

export default function Login() {
  const { login, loginWithEmail, resetPassword, settings, language } = useAppContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [loginMethod, setLoginMethod] = useState<'email' | 'phone'>('email');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<'ADMIN' | 'MODERATOR' | 'VIEWER'>('ADMIN');
  const [isInIframe] = useState(() => { try { return window.self !== window.top; } catch { return true; } });
  const bn = language === 'bn';
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setIsLoading(true);
    try {
      let loginEmail = email.trim();
      if (loginMethod === 'phone') {
        const cleanPhone = phone.replace(/[^0-9]/g, '');
        if (!cleanPhone) throw new Error(bn ? 'মোবাইল নম্বর দিন' : 'Enter mobile number');
        loginEmail = cleanPhone + '@nswo.local';
      }
      if (!loginEmail || !password) throw new Error(bn ? 'ইমেইল/মোবাইল এবং পাসওয়ার্ড দিন' : 'Enter email/mobile and password');
      localStorage.setItem('nswo_preferred_role', selectedRole);
      await loginWithEmail(loginEmail, password, rememberMe, selectedRole);
    } catch (err: any) {
      const code = err?.code || '';
      setError(code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found' ? (bn ? 'ইমেইল/মোবাইল অথবা পাসওয়ার্ড ভুল।' : 'Invalid email/mobile or password.') : code === 'auth/operation-not-allowed' ? (bn ? 'ইমেইল লগইন চালু নেই। Google দিয়ে লগইন করুন।' : 'Email login is not enabled. Use Google.') : (err?.message || (bn ? 'লগইন ব্যর্থ হয়েছে' : 'Login failed')));
    } finally { setIsLoading(false); }
  };
  const handleGoogleLogin = async () => { setError(''); setIsLoading(true); try { localStorage.setItem('nswo_preferred_role', selectedRole); await login(selectedRole); } catch (err: any) { setError(err?.message || 'Google login failed'); } finally { setIsLoading(false); } };
  const handleReset = async () => { if (!email.trim()) { setError(bn ? 'আগে ইমেইল লিখুন' : 'Enter email first'); return; } try { await resetPassword(email.trim()); setError(bn ? 'পাসওয়ার্ড রিসেট লিংক ইমেইলে পাঠানো হয়েছে।' : 'Password reset link sent.'); } catch (err: any) { setError(err?.message || 'Reset failed'); } };
  const roles = [
    { id: 'ADMIN' as const, icon: ShieldCheck, label: 'ADMIN', bn: 'অ্যাডমিন' },
    { id: 'MODERATOR' as const, icon: Users, label: 'MODERATOR', bn: 'মডারেটর' },
    { id: 'VIEWER' as const, icon: PieChart, label: 'VIEWER', bn: 'ভিউয়ার' },
  ];
  const inputCls = 'w-full rounded-xl border border-emerald-900/30 bg-white px-4 py-3 text-slate-900 outline-none focus:border-emerald-600';
  return (<div className="flex min-h-screen items-center justify-center bg-emerald-950 p-4">
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
      <div className="text-center">
        {settings?.logoURL && <img src={getImageUrl(settings.logoURL)} alt="NSWO" className="mx-auto h-20 w-20 rounded-full object-cover" />}
        <h1 className="mt-3 text-xl font-black text-emerald-950">{settings?.orgName || 'নাছিরেরটেক সমাজকল্যাণ সংস্থা'}</h1>
        <p className="text-sm text-slate-500">{bn ? 'সুরক্ষিত লগইন' : 'Secure Login'}</p>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {roles.map((r) => <button key={r.id} type="button" onClick={() => setSelectedRole(r.id)} className={'flex flex-col items-center gap-1 rounded-2xl border py-3 text-xs font-black ' + (selectedRole === r.id ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-slate-200 text-slate-600')}><r.icon size={20} />{r.label}<span className="font-semibold">{r.bn}</span></button>)}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setLoginMethod('email')} className={'flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold ' + (loginMethod === 'email' ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-500')}><Mail size={16} />{bn ? 'ইমেইল' : 'Email'}</button>
        <button type="button" onClick={() => setLoginMethod('phone')} className={'flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold ' + (loginMethod === 'phone' ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-500')}><Phone size={16} />{bn ? 'মোবাইল' : 'Mobile'}</button>
      </div>
      <form onSubmit={handleLogin} className="mt-4 space-y-3">
        {loginMethod === 'email'
          ? <input className={inputCls} type="email" autoComplete="email" placeholder={bn ? 'ইমেইল ঠিকানা' : 'Email address'} value={email} onChange={(e) => setEmail(e.target.value)} />
          : <input className={inputCls} type="tel" autoComplete="tel" placeholder={bn ? 'মোবাইল নম্বর' : 'Mobile number'} value={phone} onChange={(e) => setPhone(e.target.value)} />}
        <div className="relative">
          <input className={inputCls + ' pr-12'} type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder={bn ? 'পাসওয়ার্ড' : 'Password'} value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'} title={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
        </div>
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />{bn ? 'মনে রাখুন' : 'Remember me'}</label>
          <button type="button" className="font-bold text-emerald-800" onClick={() => setShowForgotPassword(!showForgotPassword)}>{bn ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}</button>
        </div>
        {showForgotPassword && <button type="button" onClick={handleReset} className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-100 py-2.5 text-sm font-bold text-amber-900"><KeyRound size={16} />{bn ? 'রিসেট লিংক পাঠান' : 'Send reset link'}</button>}
        {error && <p className="flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-800"><AlertCircle size={18} className="shrink-0" />{error}</p>}
        <button disabled={isLoading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 py-3.5 font-black text-white disabled:opacity-60">{isLoading && <Loader2 size={18} className="animate-spin" />}{bn ? 'লগইন করুন' : 'Login'}</button>
      </form>
      <div className="my-4 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" />{bn ? 'অথবা' : 'OR'}<span className="h-px flex-1 bg-slate-200" /></div>
      <button type="button" disabled={isLoading} onClick={handleGoogleLogin} className="w-full rounded-xl border border-slate-300 py-3.5 font-black text-slate-800 disabled:opacity-60">G&nbsp; {bn ? 'Google দিয়ে লগইন' : 'Login with Google'}</button>
      {isInIframe && <p className="mt-3 text-center text-xs text-slate-400">{bn ? 'Google লগইনে সমস্যা হলে অ্যাপটি নতুন ট্যাবে খুলুন।' : 'If Google login fails, open the app in a new tab.'}</p>}
    </motion.div>
  </div>);
}
