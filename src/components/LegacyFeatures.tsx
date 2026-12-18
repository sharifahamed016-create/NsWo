import React, { useEffect, useMemo, useRef, useState } from 'react';
import { addDoc, collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { EmailAuthProvider, isSignInWithEmailLink, reauthenticateWithCredential, sendSignInLinkToEmail, signInWithEmailLink, updatePassword } from 'firebase/auth';
import { Camera, Check, ChevronLeft, ChevronRight, Copy, Download, Eye, EyeOff, FileText, Globe, Image as ImageIcon, KeyRound, Lock, Megaphone, Plus, Printer, Save, Share, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import { auth, db } from '../lib/firebase';

type Row = Record<string, any> & { id: string };

function useCollection(name: string) {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState('');
  useEffect(() => onSnapshot(collection(db, name), (s) => { setRows(s.docs.map((d) => ({ id: d.id, ...(d.data() as any) }))); setError(''); }, (e) => setError(e.message)), [name]);
  return { rows, error };
}
function useDoc(path: string, id: string) {
  const [data, setData] = useState<any>({});
  useEffect(() => onSnapshot(doc(db, path, id), (s) => setData(s.exists() ? s.data() : {}), () => setData({})), [path, id]);
  return data;
}
export const fmt = (n: number) => '৳' + Math.round(Number(n) || 0).toLocaleString('en-US');
const num = (v: any) => Number(v) || 0;
const dateStr = (r: Row) => String(r.date || r.createdAt?.toDate?.()?.toISOString?.() || r.createdAt || '').slice(0, 10);
const isRejected = (r: Row) => /reject|বাতিল/i.test(String(r.status || ''));
const isPending = (r: Row) => /pending|অপেক্ষা|অনুমোদন/i.test(String(r.status || ''));
export async function hashPin(pin: string, salt: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nswo:' + salt + ':' + pin));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
export const POSITIONS = ['সভাপতি', 'সহ-সভাপতি', 'সাধারণ সম্পাদক', 'যুগ্ম সম্পাদক', 'কোষাধ্যক্ষ', 'সাংগঠনিক সম্পাদক', 'প্রচার সম্পাদক', 'দপ্তর সম্পাদক', 'কার্যকরী সদস্য', 'সাধারণ সদস্য', 'মডারেটর', 'উপদেষ্টা'];
export function validatePhone(phone: string) {
  const p = phone.replace(/[\s-]/g, '');
  if (/^(\+?880|0)1[3-9]\d{8}$/.test(p)) return { ok: true, label: 'বাংলাদেশি নম্বর ঠিক আছে' };
  if (/^(\+?966|0)5\d{8}$/.test(p)) return { ok: true, label: 'সৌদি নম্বর ঠিক আছে' };
  return { ok: false, label: 'সঠিক BD (01xxxxxxxxx) অথবা Saudi (+9665xxxxxxxx) নম্বর দিন' };
}
export const OCCASIONS: Record<string, { label: string; gradient: string; emoji: string }> = {
  general: { label: 'সাধারণ', gradient: 'from-emerald-950 via-emerald-800 to-teal-700', emoji: '🌿' },
  eid: { label: 'ঈদ', gradient: 'from-emerald-900 via-green-700 to-amber-500', emoji: '🌙' },
  ramadan: { label: 'রমজান / ইফতার', gradient: 'from-indigo-950 via-emerald-900 to-amber-600', emoji: '🕌' },
  independence: { label: 'স্বাধীনতা দিবস', gradient: 'from-green-900 via-emerald-700 to-red-700', emoji: '🇧🇩' },
  victory: { label: 'বিজয় দিবস', gradient: 'from-red-900 via-emerald-800 to-green-600', emoji: '🏆' },
  newyear: { label: 'নববর্ষ', gradient: 'from-rose-900 via-red-700 to-amber-500', emoji: '🎉' },
  milad: { label: 'মিলাদ / দোয়া মাহফিল', gradient: 'from-teal-950 via-cyan-800 to-emerald-600', emoji: '🤲' },
  relief: { label: 'ত্রাণ / মানবিক সহায়তা', gradient: 'from-sky-950 via-blue-800 to-emerald-600', emoji: '❤️' },
};
function photoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const scale = Math.min(1, 900 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale); c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.78)); };
    img.onerror = reject; img.src = url;
  });
}
const inputCls = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600';
const btnCls = 'inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50';

/* ---------- PWA install prompt (Android + iPhone) ---------- */
export function InstallPrompt() {
  const [deferred, setDeferred] = useState<any>(null);
  const [show, setShow] = useState(false);
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
  useEffect(() => {
    if (standalone || localStorage.getItem('nswo-install-dismissed')) return;
    const h = (e: any) => { e.preventDefault(); setDeferred(e); setShow(true); };
    window.addEventListener('beforeinstallprompt', h);
    if (isIos) { const t = setTimeout(() => setShow(true), 2500); return () => { clearTimeout(t); window.removeEventListener('beforeinstallprompt', h); }; }
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  if (!show || standalone) return null;
  return (<div className="fixed bottom-20 left-3 right-3 z-[90] mx-auto max-w-md rounded-2xl bg-emerald-950 p-4 text-white shadow-2xl sm:bottom-4">
    <button aria-label="বন্ধ করুন" className="float-right" onClick={() => { setShow(false); localStorage.setItem('nswo-install-dismissed', '1'); }}><X size={18} /></button>
    <p className="font-bold">📱 NSWO অ্যাপটি হোম স্ক্রিনে যোগ করুন</p>
    {isIos && !deferred ? <p className="mt-1 text-sm text-emerald-100">iPhone: Safari-তে <Share size={14} className="inline" /> Share বাটনে চাপ দিয়ে “Add to Home Screen” বেছে নিন।</p>
      : <button className={btnCls + ' mt-3 w-full bg-amber-500 text-emerald-950'} onClick={async () => { if (deferred) { deferred.prompt(); await deferred.userChoice; setShow(false); } }}><Download size={16} /> অ্যাপ ইনস্টল করুন</button>}
  </div>);
}

/* ---------- Email-link login ---------- */
export function EmailLinkLogin() {
  const [email, setEmail] = useState(localStorage.getItem('nswo-email-link') || '');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (isSignInWithEmailLink(auth, window.location.href)) {
      const saved = localStorage.getItem('nswo-email-link') || window.prompt('লগইন সম্পূর্ণ করতে আপনার ইমেইলটি আবার লিখুন') || '';
      if (saved) signInWithEmailLink(auth, saved, window.location.href).then(() => { localStorage.removeItem('nswo-email-link'); window.history.replaceState({}, '', window.location.pathname); }).catch((e) => setMsg('ইমেইল লিংক কাজ করেনি: ' + e.message));
    }
  }, []);
  return (<div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
    <p className="text-sm font-bold text-emerald-900">✉️ ইমেইল লিংক দিয়ে লগইন (পাসওয়ার্ড ছাড়া)</p>
    <div className="mt-2 flex gap-2"><input className={inputCls} type="email" placeholder="আপনার ইমেইল" value={email} onChange={(e) => setEmail(e.target.value)} />
    <button className={btnCls} onClick={async () => { try { await sendSignInLinkToEmail(auth, email.trim(), { url: window.location.origin + window.location.pathname, handleCodeInApp: true }); localStorage.setItem('nswo-email-link', email.trim()); setMsg('লগইন লিংক ইমেইলে পাঠানো হয়েছে। ইনবক্স/স্প্যাম চেক করুন।'); } catch (e: any) { setMsg('পাঠানো যায়নি: ' + e.message + ' (Firebase-এ Email-link চালু ও এই ডোমেইন authorized থাকতে হবে)'); } }}>লিংক পাঠান</button></div>
    {msg && <p className="mt-2 text-xs text-emerald-900">{msg}</p>}
  </div>);
}

/* ---------- Cover carousel + circular album ---------- */
function CoverCarousel({ covers }: { covers: { src: string; title?: string; occasion?: string }[] }) {
  const [i, setI] = useState(0);
  useEffect(() => { if (covers.length < 2) return; const t = setInterval(() => setI((v) => (v + 1) % covers.length), 4000); return () => clearInterval(t); }, [covers.length]);
  const cur = covers[i % Math.max(1, covers.length)];
  const theme = OCCASIONS[cur?.occasion || 'general'] || OCCASIONS.general;
  return (<section className={'relative overflow-hidden rounded-3xl bg-gradient-to-br text-white shadow-xl ' + theme.gradient}>
    {cur?.src ? <img src={cur.src} alt={cur.title || 'NSWO কভার ছবি'} className="h-64 w-full object-cover sm:h-80" /> : <div className="flex h-64 items-center justify-center text-7xl sm:h-80">{theme.emoji}</div>}
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-5 pt-16">
      <p className="text-xs font-bold uppercase tracking-widest text-amber-300">{theme.emoji} {theme.label}</p>
      <h1 className="text-2xl font-black sm:text-3xl">{cur?.title || 'নাছিরেরটেক সমাজকল্যাণ সংস্থা (NSWO)'}</h1>
    </div>
    {covers.length > 1 && <><button aria-label="আগের ছবি" className="absolute left-2 top-1/2 rounded-full bg-black/40 p-2" onClick={() => setI((i - 1 + covers.length) % covers.length)}><ChevronLeft /></button>
    <button aria-label="পরের ছবি" className="absolute right-2 top-1/2 rounded-full bg-black/40 p-2" onClick={() => setI((i + 1) % covers.length)}><ChevronRight /></button>
    <div className="absolute bottom-2 right-4 flex gap-1">{covers.map((_, d) => <span key={d} className={'h-2 w-2 rounded-full ' + (d === i % covers.length ? 'bg-amber-400' : 'bg-white/50')} />)}</div></>}
  </section>);
}
function CircularAlbum({ album }: { album: Row }) {
  const photos: string[] = (album.photos || []).filter(Boolean).slice(0, 10);
  const theme = OCCASIONS[album.occasion || 'general'] || OCCASIONS.general;
  return (<article className="rounded-3xl bg-white p-4 shadow">
    <style>{'@keyframes nswoOrbit{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}'}</style>
    <div className={'relative mx-auto h-72 w-72 max-w-full rounded-full bg-gradient-to-br ' + theme.gradient}>
      {album.cover && <img src={album.cover} alt={album.title} className="absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white object-cover shadow-xl" />}
      <div className="absolute inset-0" style={{ animation: 'nswoOrbit 40s linear infinite' }}>
        {photos.map((p, idx) => { const a = (idx / Math.max(1, photos.length)) * Math.PI * 2; const x = 50 + 42 * Math.cos(a); const y = 50 + 42 * Math.sin(a); return <img key={idx} src={p} alt={(album.title || 'অ্যালবাম') + ' ছবি ' + (idx + 1)} className="absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white object-cover shadow" style={{ left: x + '%', top: y + '%' }} />; })}
      </div>
    </div>
    <h3 className="mt-3 text-center font-black text-emerald-950">{theme.emoji} {album.title}</h3>
    <p className="text-center text-xs text-slate-500">{theme.label}{album.date ? ' • ' + album.date : ''} • {photos.length}টি ছবি</p>
    {photos.length > 0 && <div className="mt-3 grid grid-cols-4 gap-2">{photos.map((p, idx) => <img key={idx} src={p} alt="" className="h-16 w-full rounded-xl object-cover" />)}</div>}
  </article>);
}

/* ---------- Public member portal ---------- */
export function PublicPortal({ onBack }: { onBack: () => void }) {
  const members = useCollection('members'); const payments = useCollection('payments'); const expenses = useCollection('expenses');
  const notices = useCollection('notices'); const events = useCollection('events'); const albums = useCollection('programme_albums');
  const page = useDoc('settings', 'pageContent');
  const [q, setQ] = useState('');
  const income = payments.rows.filter((r) => !isRejected(r)).reduce((s, r) => s + num(r.amount), 0);
  const expense = expenses.rows.filter((r) => !isRejected(r)).reduce((s, r) => s + num(r.amount), 0);
  const covers = useMemo(() => {
    const list: any[] = [];
    (page.covers || []).forEach((c: any) => list.push(typeof c === 'string' ? { src: c, title: page.heroTitle, occasion: page.occasion } : c));
    albums.rows.forEach((a) => { if (a.cover) list.push({ src: a.cover, title: a.title, occasion: a.occasion }); });
    events.rows.forEach((e) => { const src = e.image || e.photo || e.cover; if (src) list.push({ src, title: e.title || e.name, occasion: e.occasion }); });
    return list.filter((c) => c.src);
  }, [page, albums.rows, events.rows]);
  const gallery = useMemo(() => [...albums.rows.flatMap((a) => a.photos || []), ...events.rows.map((e) => e.image || e.photo).filter(Boolean)], [albums.rows, events.rows]);
  const shownMembers = members.rows.filter((m) => !q || String(m.name || '').includes(q));
  return (<main className="mx-auto min-h-screen max-w-5xl space-y-6 bg-emerald-50/60 p-3 pb-24 sm:p-6">
    <button className="text-sm font-bold text-emerald-800" onClick={onBack}>← লগইনে ফিরুন</button>
    <CoverCarousel covers={covers} />
    {page.heroSubtitle && <p className="rounded-2xl bg-white p-4 text-center font-semibold text-emerald-950 shadow">{page.heroSubtitle}</p>}
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[['মোট সদস্য', members.rows.length + ' জন'], ['মোট আয়', fmt(income)], ['মোট ব্যয়', fmt(expense)], ['বর্তমান ব্যালেন্স', fmt(income - expense)]].map(([k, v]) => <div key={k} className="rounded-2xl bg-white p-4 text-center shadow"><p className="text-xs text-slate-500">{k}</p><p className="mt-1 text-lg font-black text-emerald-900">{v}</p></div>)}
    </section>
    {(members.error || payments.error) && <p className="rounded-xl bg-amber-100 p-3 text-sm">তথ্য লোড হতে সমস্যা হচ্ছে, একটু পরে আবার চেষ্টা করুন।</p>}
    <section className="rounded-3xl bg-white p-4 shadow"><h2 className="flex items-center gap-2 font-black text-emerald-950"><Megaphone size={18} /> নোটিশ ও সংবাদ</h2>
      <div className="mt-3 space-y-3">{notices.rows.slice(0, 8).map((n) => <article key={n.id} className="border-b pb-3 last:border-0">{(n.image || n.photo) && <img src={n.image || n.photo} alt="" className="mb-2 h-40 w-full rounded-2xl object-cover" />}<h3 className="font-bold">{n.title || 'নোটিশ'}</h3><p className="text-sm text-slate-600">{n.content || n.description || n.body || ''}</p><p className="text-xs text-slate-400">{dateStr(n)}</p></article>)}{!notices.rows.length && <p className="text-sm text-slate-500">এখনো কোনো নোটিশ প্রকাশিত হয়নি।</p>}</div></section>
    <section><h2 className="mb-3 font-black text-emerald-950">📸 কর্মসূচির ছবির অ্যালবাম</h2>
      <div className="grid gap-4 sm:grid-cols-2">{albums.rows.map((a) => <CircularAlbum key={a.id} album={a} />)}</div>
      {!albums.rows.length && <p className="rounded-2xl bg-white p-4 text-sm text-slate-500 shadow">অ্যালবাম এখনো যোগ করা হয়নি — অ্যাডমিন “পেজ এডিটর” থেকে কর্মসূচির ছবি যোগ করতে পারবেন।</p>}</section>
    {gallery.length > 0 && <section className="rounded-3xl bg-white p-4 shadow"><h2 className="font-black text-emerald-950">🖼️ গ্যালারি</h2><div className="mt-3 grid grid-cols-3 gap-2">{gallery.slice(0, 24).map((g, i) => <img key={i} src={g} alt="NSWO গ্যালারি ছবি" className="h-24 w-full rounded-xl object-cover" />)}</div></section>}
    <section className="rounded-3xl bg-white p-4 shadow"><h2 className="font-black text-emerald-950">🎯 কার্যক্রম / কর্মসূচি</h2><div className="mt-3 space-y-3">{events.rows.slice(0, 10).map((e) => <article key={e.id} className="flex gap-3">{(e.image || e.photo) && <img src={e.image || e.photo} alt="" className="h-16 w-16 rounded-xl object-cover" />}<div><h3 className="font-bold">{e.title || e.name}</h3><p className="text-sm text-slate-600">{e.description || ''}</p><p className="text-xs text-slate-400">{dateStr(e)}</p></div></article>)}{!events.rows.length && <p className="text-sm text-slate-500">কার্যক্রমের তথ্য শীঘ্রই আসছে।</p>}</div></section>
    <section className="rounded-3xl bg-white p-4 shadow"><h2 className="flex items-center gap-2 font-black text-emerald-950"><Users size={18} /> সদস্য তালিকা</h2>
      <input className={inputCls + ' mt-3'} placeholder="নাম দিয়ে খুঁজুন" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="mt-3 grid gap-2 sm:grid-cols-2">{shownMembers.slice(0, 100).map((m) => <div key={m.id} className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-3">{m.photo ? <img src={m.photo} alt="" className="h-11 w-11 rounded-full object-cover" /> : <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-700 font-black text-white">{String(m.name || '?').slice(0, 1)}</span>}<div><p className="font-bold">{m.name}</p><p className="text-xs text-slate-500">{m.position || m.role || 'সাধারণ সদস্য'}</p></div></div>)}</div></section>
    <p className="text-center text-xs text-slate-500">এটি পাবলিক পোর্টাল — এখানে কোনো সম্পাদনার সুযোগ নেই। ব্যক্তিগত হিসাব দেখতে PIN পোর্টাল ব্যবহার করুন।</p>
  </main>);
}

/* ---------- Moderator / member PIN portal (per-person PIN, no default) ---------- */
export function PinPortal({ onBack }: { onBack: () => void }) {
  const members = useCollection('members'); const payments = useCollection('payments'); const expenses = useCollection('expenses');
  const [phone, setPhone] = useState(''); const [pin, setPin] = useState(''); const [showPin, setShowPin] = useState(false);
  const [me, setMe] = useState<Row | null>(null); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false);
  const login = async () => {
    setBusy(true); setMsg('');
    const digits = phone.replace(/\D/g, '').slice(-10);
    const found = members.rows.find((m) => String(m.phone || m.mobile || '').replace(/\D/g, '').endsWith(digits) && digits.length >= 10);
    if (!found) { setMsg('এই মোবাইল নম্বরে কোনো সদস্য পাওয়া যায়নি।'); setBusy(false); return; }
    if (!found.pinHash) { setMsg('আপনার জন্য এখনো PIN সেট করা হয়নি। অ্যাডমিনকে আপনার ব্যক্তিগত PIN সেট করতে বলুন। (কোনো ডিফল্ট PIN নেই)'); setBusy(false); return; }
    const ok = (await hashPin(pin, found.id)) === found.pinHash;
    if (!ok) { setMsg('PIN ভুল হয়েছে। আবার চেষ্টা করুন।'); setBusy(false); return; }
    setMe(found); setBusy(false);
  };
  const myPayments = me ? payments.rows.filter((p) => p.memberId === me.id || String(p.memberName || '') === String(me.name || '')) : [];
  const paid = myPayments.filter((p) => !isRejected(p)).reduce((s, p) => s + num(p.amount), 0);
  const isMod = me && /moderator|admin|মডারেটর|সভাপতি|সম্পাদক|কোষাধ্যক্ষ/i.test(String(me.role || '') + ' ' + String(me.position || ''));
  const pendingCount = [...payments.rows, ...expenses.rows].filter(isPending).length;
  return (<main className="mx-auto min-h-screen max-w-2xl space-y-4 bg-emerald-50/60 p-3 pb-24 sm:p-6">
    <button className="text-sm font-bold text-emerald-800" onClick={onBack}>← লগইনে ফিরুন</button>
    <section className="rounded-3xl bg-white p-5 shadow"><h1 className="flex items-center gap-2 text-xl font-black text-emerald-950"><KeyRound /> মডারেটর / সদস্য PIN পোর্টাল</h1>
    {!me ? <div className="mt-4 space-y-3">
      <input className={inputCls} inputMode="tel" placeholder="আপনার মোবাইল নম্বর (BD / Saudi)" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <div className="relative"><input className={inputCls} type={showPin ? 'text' : 'password'} inputMode="numeric" placeholder="আপনার ব্যক্তিগত PIN" value={pin} onChange={(e) => setPin(e.target.value)} />
      <button type="button" aria-label="PIN দেখুন/লুকান" className="absolute right-3 top-3 text-slate-500" onClick={() => setShowPin(!showPin)}>{showPin ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
      <button className={btnCls + ' w-full'} disabled={busy || pin.length < 4} onClick={login}><Lock size={16} /> PIN দিয়ে প্রবেশ করুন</button>
      {msg && <p className="rounded-xl bg-amber-100 p-3 text-sm">{msg}</p>}
      <p className="text-xs text-slate-500">প্রত্যেকের PIN আলাদা এবং অ্যাডমিন সেট করেন। কোনো ডেমো/ডিফল্ট PIN নেই।</p></div>
    : <div className="mt-4 space-y-4"><p className="font-bold">আসসালামু আলাইকুম, {me.name} ({me.position || me.role || 'সদস্য'})</p>
      <div className="grid grid-cols-2 gap-3"><div className="rounded-2xl bg-emerald-50 p-4 text-center"><p className="text-xs">আমার মোট জমা</p><p className="text-lg font-black">{fmt(paid)}</p></div>
      <div className="rounded-2xl bg-emerald-50 p-4 text-center"><p className="text-xs">রসিদের সংখ্যা</p><p className="text-lg font-black">{myPayments.length}টি</p></div></div>
      {isMod && <div className="rounded-2xl bg-amber-50 p-4 text-sm"><p className="flex items-center gap-2 font-bold"><ShieldCheck size={16} /> মডারেটর সারাংশ</p><p className="mt-1">অনুমোদনের অপেক্ষায়: {pendingCount}টি এন্ট্রি • মোট আয় {fmt(payments.rows.filter((r) => !isRejected(r)).reduce((s, r) => s + num(r.amount), 0))} • মোট ব্যয় {fmt(expenses.rows.filter((r) => !isRejected(r)).reduce((s, r) => s + num(r.amount), 0))}</p></div>}
      <div className="space-y-2">{myPayments.slice(0, 30).map((p) => <div key={p.id} className="flex justify-between rounded-xl border p-3 text-sm"><span>{dateStr(p)} • {p.category || p.type || 'জমা'}{p.receiptNo ? ' • রসিদ ' + p.receiptNo : ''}</span><b>{fmt(num(p.amount))}</b></div>)}{!myPayments.length && <p className="text-sm text-slate-500">আপনার নামে এখনো কোনো জমার রেকর্ড নেই।</p>}</div>
      <button className="text-sm font-bold text-red-700" onClick={() => { setMe(null); setPin(''); }}>লগ আউট</button></div>}
    </section></main>);
}

/* ---------- Monthly / yearly account report: copy + print/PDF + signatures ---------- */
export function AccountReportPanel() {
  const payments = useCollection('payments'); const expenses = useCollection('expenses');
  const now = new Date(); const [mode, setMode] = useState<'month' | 'year'>('month');
  const [period, setPeriod] = useState(now.toISOString().slice(0, 7)); const [year, setYear] = useState(String(now.getFullYear())); const [copied, setCopied] = useState(false);
  const inPeriod = (r: Row) => mode === 'month' ? dateStr(r).startsWith(period) : dateStr(r).startsWith(year);
  const inc = payments.rows.filter((r) => inPeriod(r) && !isRejected(r)); const exp = expenses.rows.filter((r) => inPeriod(r) && !isRejected(r));
  const incTotal = inc.reduce((s, r) => s + num(r.amount), 0); const expTotal = exp.reduce((s, r) => s + num(r.amount), 0);
  const receipts = inc.filter((r) => r.receiptNo || /receipt|রসিদ/i.test(String(r.type || ''))).length;
  const monthly = inc.filter((r) => /monthly|মাসিক/i.test(String(r.category || r.type || ''))).length;
  const title = mode === 'month' ? 'মাসিক হিসাব রিপোর্ট (' + period + ')' : 'বার্ষিক হিসাব রিপোর্ট (' + year + ')';
  const summary = ['নাছিরেরটেক সমাজকল্যাণ সংস্থা (NSWO)', title, 'মোট আয়: ' + fmt(incTotal) + ' (' + inc.length + 'টি এন্ট্রি, রসিদ ' + receipts + 'টি, মাসিক চাঁদা ' + monthly + 'টি)', 'মোট ব্যয়: ' + fmt(expTotal) + ' (' + exp.length + 'টি এন্ট্রি)', 'ব্যালেন্স: ' + fmt(incTotal - expTotal)].join('\n');
  const print = () => { const w = window.open('', '_blank'); if (!w) return; w.document.write('<html><head><title>' + title + '</title><style>body{font-family:sans-serif;padding:32px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:6px;text-align:left}.sig{display:flex;justify-content:space-between;margin-top:70px}</style></head><body><h2>নাছিরেরটেক সমাজকল্যাণ সংস্থা (NSWO)</h2><h3>' + title + '</h3><p>মোট আয়: ' + fmt(incTotal) + ' • মোট ব্যয়: ' + fmt(expTotal) + ' • ব্যালেন্স: ' + fmt(incTotal - expTotal) + '</p><h4>আয়</h4><table><tr><th>তারিখ</th><th>বিবরণ</th><th>পরিমাণ</th></tr>' + inc.map((r) => '<tr><td>' + dateStr(r) + '</td><td>' + (r.memberName || r.category || r.type || '') + '</td><td>' + fmt(num(r.amount)) + '</td></tr>').join('') + '</table><h4>ব্যয়</h4><table><tr><th>তারিখ</th><th>বিবরণ</th><th>পরিমাণ</th></tr>' + exp.map((r) => '<tr><td>' + dateStr(r) + '</td><td>' + (r.title || r.category || '') + '</td><td>' + fmt(num(r.amount)) + '</td></tr>').join('') + '</table><div class="sig"><span>কোষাধ্যক্ষের স্বাক্ষর<br>______________</span><span>সাধারণ সম্পাদকের স্বাক্ষর<br>______________</span><span>সভাপতির স্বাক্ষর<br>______________</span></div><script>window.print()</' + 'script></body></html>'); w.document.close(); };
  return (<section className="rounded-3xl bg-white p-4 shadow"><h2 className="flex items-center gap-2 font-black text-emerald-950"><FileText size={18} /> মাসিক / বার্ষিক হিসাব রিপোর্ট</h2>
    <div className="mt-3 flex flex-wrap gap-2"><select className={inputCls + ' w-auto'} value={mode} onChange={(e) => setMode(e.target.value as any)}><option value="month">মাসিক</option><option value="year">বার্ষিক</option></select>
    {mode === 'month' ? <input className={inputCls + ' w-auto'} type="month" value={period} onChange={(e) => setPeriod(e.target.value)} /> : <input className={inputCls + ' w-28'} type="number" value={year} onChange={(e) => setYear(e.target.value)} />}</div>
    <pre className="mt-3 whitespace-pre-wrap rounded-2xl bg-emerald-50 p-4 text-sm">{summary}</pre>
    <div className="mt-3 flex flex-wrap gap-2"><button className={btnCls} onClick={async () => { await navigator.clipboard.writeText(summary); setCopied(true); }}><Copy size={16} /> {copied ? 'কপি হয়েছে ✓' : 'সারাংশ কপি করুন'}</button>
    <button className={btnCls + ' bg-slate-800'} onClick={print}><Printer size={16} /> প্রিন্ট / PDF</button></div>
    <div className="mt-8 grid grid-cols-3 gap-3 text-center text-xs text-slate-600"><span>কোষাধ্যক্ষের স্বাক্ষর<br />______________</span><span>সাধারণ সম্পাদকের স্বাক্ষর<br />______________</span><span>সভাপতির স্বাক্ষর<br />______________</span></div></section>);
}

/* ---------- Change password (Facebook-style) ---------- */
export function ChangePasswordPanel() {
  const [cur, setCur] = useState(''); const [next, setNext] = useState(''); const [confirm, setConfirm] = useState(''); const [show, setShow] = useState(false); const [msg, setMsg] = useState('');
  const submit = async () => {
    const user = auth.currentUser; if (!user?.email) { setMsg('আগে ইমেইল/পাসওয়ার্ড দিয়ে লগইন করুন।'); return; }
    if (next.length < 6) { setMsg('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'); return; }
    if (next !== confirm) { setMsg('নতুন পাসওয়ার্ড দুটি মিলছে না।'); return; }
    try { await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, cur)); await updatePassword(user, next); setMsg('✅ পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।'); setCur(''); setNext(''); setConfirm(''); }
    catch (e: any) { setMsg('পরিবর্তন হয়নি: ' + (e.code === 'auth/wrong-password' || e.code === 'auth/invalid-credential' ? 'বর্তমান পাসওয়ার্ড ভুল।' : e.message)); }
  };
  const field = (label: string, v: string, set: (s: string) => void) => (<label className="block text-sm font-semibold">{label}<span className="relative mt-1 block"><input className={inputCls} type={show ? 'text' : 'password'} value={v} onChange={(e) => set(e.target.value)} /><button type="button" aria-label="পাসওয়ার্ড দেখুন/লুকান" className="absolute right-3 top-3 text-slate-500" onClick={() => setShow(!show)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>);
  return (<section className="rounded-3xl bg-white p-4 shadow"><h2 className="flex items-center gap-2 font-black text-emerald-950"><Lock size={18} /> পাসওয়ার্ড পরিবর্তন</h2>
    <div className="mt-3 space-y-3">{field('বর্তমান পাসওয়ার্ড', cur, setCur)}{field('নতুন পাসওয়ার্ড', next, setNext)}{field('নতুন পাসওয়ার্ড আবার লিখুন', confirm, setConfirm)}
    <button className={btnCls} onClick={submit}>পাসওয়ার্ড পরিবর্তন করুন</button>{msg && <p className="text-sm">{msg}</p>}</div></section>);
}

/* ---------- Admin: page editor, album editor, PINs, approvals, member checker ---------- */
export function LegacyAdminPanel() {
  const members = useCollection('members'); const payments = useCollection('payments'); const expenses = useCollection('expenses'); const albums = useCollection('programme_albums');
  const page = useDoc('settings', 'pageContent');
  const [heroTitle, setHeroTitle] = useState(''); const [heroSubtitle, setHeroSubtitle] = useState(''); const [occasion, setOccasion] = useState('general');
  const [coverUrl, setCoverUrl] = useState(''); const [msg, setMsg] = useState('');
  const [albumTitle, setAlbumTitle] = useState(''); const [albumOccasion, setAlbumOccasion] = useState('general'); const [albumCover, setAlbumCover] = useState(''); const [albumPhotos, setAlbumPhotos] = useState<string[]>([]);
  const [pinMember, setPinMember] = useState(''); const [pinValue, setPinValue] = useState('');
  const [checkPhone, setCheckPhone] = useState(''); const [checkPosition, setCheckPosition] = useState(POSITIONS[9]);
  const coversRef = useRef<HTMLInputElement>(null); const albumRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (page.heroTitle) setHeroTitle(page.heroTitle); if (page.heroSubtitle) setHeroSubtitle(page.heroSubtitle); if (page.occasion) setOccasion(page.occasion); }, [page.heroTitle, page.heroSubtitle, page.occasion]);
  const savePage = async (extra: any = {}) => { try { await setDoc(doc(db, 'settings', 'pageContent'), { heroTitle, heroSubtitle, occasion, ...extra }, { merge: true }); setMsg('✅ পেজ সংরক্ষিত হয়েছে। পাবলিক পোর্টালে দেখা যাবে।'); } catch (e: any) { setMsg('সংরক্ষণ হয়নি: ' + e.message); } };
  const addCover = async (src: string) => { const covers = [...(page.covers || []), { src, title: heroTitle || 'NSWO', occasion }]; await savePage({ covers }); };
  const createAlbum = async () => { if (!albumTitle.trim()) { setMsg('অ্যালবামের নাম দিন।'); return; } try { await addDoc(collection(db, 'programme_albums'), { title: albumTitle.trim(), occasion: albumOccasion, cover: albumCover || albumPhotos[0] || '', photos: albumPhotos, date: new Date().toISOString().slice(0, 10) }); setAlbumTitle(''); setAlbumCover(''); setAlbumPhotos([]); setMsg('✅ অ্যালবাম যোগ হয়েছে।'); } catch (e: any) { setMsg('অ্যালবাম যোগ হয়নি: ' + e.message + ' (Firestore rules-এ programme_albums অনুমতি লাগতে পারে)'); } };
  const pending = [...payments.rows.map((r) => ({ ...r, _col: 'payments', _label: 'আয়/জমা' })), ...expenses.rows.map((r) => ({ ...r, _col: 'expenses', _label: 'ব্যয়' })), ...members.rows.filter(isPending).map((r) => ({ ...r, _col: 'members', _label: 'সদস্য' }))].filter(isPending);
  const phoneCheck = validatePhone(checkPhone);
  const duplicate = checkPhone && members.rows.find((m) => String(m.phone || m.mobile || '').replace(/\D/g, '').slice(-10) === checkPhone.replace(/\D/g, '').slice(-10));
  return (<div className="space-y-4">
    {msg && <p className="rounded-xl bg-amber-100 p-3 text-sm">{msg}</p>}
    <section className="rounded-3xl bg-white p-4 shadow"><h2 className="flex items-center gap-2 font-black text-emerald-950"><Globe size={18} /> পেজ এডিটর (পাবলিক পোর্টাল)</h2>
      <div className="mt-3 space-y-3"><input className={inputCls} placeholder="কভারের শিরোনাম" value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} />
      <textarea className={inputCls} placeholder="স্বাগত বার্তা / উপ-শিরোনাম" value={heroSubtitle} onChange={(e) => setHeroSubtitle(e.target.value)} />
      <select className={inputCls} value={occasion} onChange={(e) => setOccasion(e.target.value)}>{Object.entries(OCCASIONS).map(([k, v]) => <option key={k} value={k}>{v.emoji} {v.label} (থিম)</option>)}</select>
      <div className="flex gap-2"><input className={inputCls} placeholder="কভার ছবির লিংক (URL)" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} /><button className={btnCls} onClick={() => coverUrl && addCover(coverUrl)}><Plus size={16} /> কভার যোগ</button></div>
      <input ref={coversRef} type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) addCover(await photoToDataUrl(f)); }} />
      <div className="flex flex-wrap gap-2"><button className={btnCls + ' bg-slate-800'} onClick={() => coversRef.current?.click()}><Camera size={16} /> ছবি আপলোড করে কভার যোগ</button>
      <button className={btnCls} onClick={() => savePage()}><Save size={16} /> পেজ সংরক্ষণ</button></div>
      {(page.covers || []).length > 0 && <div className="flex flex-wrap gap-2">{(page.covers || []).map((c: any, i: number) => <span key={i} className="relative"><img src={typeof c === 'string' ? c : c.src} alt="কভার" className="h-16 w-24 rounded-xl object-cover" /><button aria-label="কভার মুছুন" className="absolute -right-1 -top-1 rounded-full bg-red-600 p-1 text-white" onClick={() => savePage({ covers: (page.covers || []).filter((_: any, d: number) => d !== i) })}><Trash2 size={12} /></button></span>)}</div>}
      </div></section>
    <section className="rounded-3xl bg-white p-4 shadow"><h2 className="flex items-center gap-2 font-black text-emerald-950"><ImageIcon size={18} /> কর্মসূচির ছবির অ্যালবাম তৈরি</h2>
      <div className="mt-3 space-y-3"><input className={inputCls} placeholder="অ্যালবামের নাম (যেমন: ঈদ পুনর্মিলনী ২০২৬)" value={albumTitle} onChange={(e) => setAlbumTitle(e.target.value)} />
      <select className={inputCls} value={albumOccasion} onChange={(e) => setAlbumOccasion(e.target.value)}>{Object.entries(OCCASIONS).map(([k, v]) => <option key={k} value={k}>{v.emoji} {v.label}</option>)}</select>
      <input className={inputCls} placeholder="কভার ছবির লিংক (খালি রাখলে প্রথম ছবি)" value={albumCover} onChange={(e) => setAlbumCover(e.target.value)} />
      <input ref={albumRef} type="file" accept="image/*" multiple className="hidden" onChange={async (e) => { const files = Array.from(e.target.files || []).slice(0, 10); const urls = await Promise.all(files.map(photoToDataUrl)); setAlbumPhotos((p) => [...p, ...urls].slice(0, 10)); }} />
      <div className="flex flex-wrap gap-2"><button className={btnCls + ' bg-slate-800'} onClick={() => albumRef.current?.click()}><Camera size={16} /> ছবি বেছে নিন ({albumPhotos.length}টি)</button>
      <button className={btnCls} onClick={createAlbum}><Plus size={16} /> অ্যালবাম প্রকাশ করুন</button></div>
      {albumPhotos.length > 0 && <div className="flex flex-wrap gap-2">{albumPhotos.map((p, i) => <img key={i} src={p} alt="" className="h-16 w-16 rounded-xl object-cover" />)}</div>}
      {albums.rows.map((a) => <div key={a.id} className="flex items-center justify-between rounded-xl border p-3 text-sm"><span>{a.title} ({(a.photos || []).length}টি ছবি)</span><button className="font-bold text-red-700" onClick={() => deleteDoc(doc(db, 'programme_albums', a.id))}>মুছুন</button></div>)}
      </div></section>
    <section className="rounded-3xl bg-white p-4 shadow"><h2 className="flex items-center gap-2 font-black text-emerald-950"><KeyRound size={18} /> সদস্য/মডারেটরের ব্যক্তিগত PIN সেট করুন</h2>
      <div className="mt-3 space-y-3"><select className={inputCls} value={pinMember} onChange={(e) => setPinMember(e.target.value)}><option value="">সদস্য বেছে নিন</option>{members.rows.map((m) => <option key={m.id} value={m.id}>{m.name} — {m.position || m.role || 'সদস্য'}{m.pinHash ? ' (PIN সেট আছে)' : ''}</option>)}</select>
      <input className={inputCls} inputMode="numeric" placeholder="নতুন PIN (কমপক্ষে ৪ সংখ্যা)" value={pinValue} onChange={(e) => setPinValue(e.target.value)} />
      <div className="flex gap-2"><button className={btnCls} disabled={!pinMember || pinValue.length < 4} onClick={async () => { await updateDoc(doc(db, 'members', pinMember), { pinHash: await hashPin(pinValue, pinMember) }); setPinValue(''); setMsg('✅ PIN সেট হয়েছে। সদস্যকে ব্যক্তিগতভাবে জানিয়ে দিন।'); }}>PIN সেট করুন</button>
      <button className={btnCls + ' bg-red-700'} disabled={!pinMember} onClick={async () => { await updateDoc(doc(db, 'members', pinMember), { pinHash: '' }); setMsg('PIN মুছে দেওয়া হয়েছে।'); }}>PIN মুছুন</button></div></div></section>
    <section className="rounded-3xl bg-white p-4 shadow"><h2 className="flex items-center gap-2 font-black text-emerald-950"><Check size={18} /> অনুমোদনের তালিকা (Approvals)</h2>
      <div className="mt-3 space-y-2">{pending.map((r) => <div key={r._col + r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm"><span><b>{r._label}</b> • {r.memberName || r.name || r.title || r.category || ''} {r.amount ? '• ' + fmt(num(r.amount)) : ''} • {dateStr(r)}</span>
      <span className="flex gap-2"><button className="rounded-lg bg-emerald-700 px-3 py-1.5 font-bold text-white" onClick={() => updateDoc(doc(db, r._col, r.id), { status: 'approved' })}>অনুমোদন</button>
      <button className="rounded-lg bg-red-700 px-3 py-1.5 font-bold text-white" onClick={() => updateDoc(doc(db, r._col, r.id), { status: 'rejected' })}>বাতিল</button></span></div>)}
      {!pending.length && <p className="text-sm text-slate-500">অনুমোদনের অপেক্ষায় কিছু নেই। 🎉</p>}</div></section>
    <section className="rounded-3xl bg-white p-4 shadow"><h2 className="flex items-center gap-2 font-black text-emerald-950"><Users size={18} /> নতুন সদস্য যাচাই (ফোন / ডুপ্লিকেট / পদবি)</h2>
      <div className="mt-3 space-y-3"><input className={inputCls} placeholder="মোবাইল নম্বর লিখুন" value={checkPhone} onChange={(e) => setCheckPhone(e.target.value)} />
      <select className={inputCls} value={checkPosition} onChange={(e) => setCheckPosition(e.target.value)}>{POSITIONS.map((p) => <option key={p}>{p}</option>)}</select>
      {checkPhone && <p className={'rounded-xl p-3 text-sm ' + (phoneCheck.ok && !duplicate ? 'bg-emerald-100' : 'bg-amber-100')}>{phoneCheck.label}{duplicate ? ' ⚠️ সতর্কতা: এই নম্বরে ইতিমধ্যে সদস্য আছেন — ' + duplicate.name : ''} • নির্বাচিত পদবি: {checkPosition}</p>}</div></section>
    <AccountReportPanel />
    <ChangePasswordPanel />
  </div>);
}
