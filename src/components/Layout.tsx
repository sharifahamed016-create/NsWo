import React, { useState } from 'react';
import { Award, BarChart3, Bell, BookOpen, Calendar, CreditCard, Droplets, FileText, Globe, Heart, Home, Languages, LayoutGrid, LogOut, Menu, MessageSquare, PieChart, Search, Settings, Shield, Sparkles, Users, Video, Vote, Wallet, X } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { getImageUrl } from '../lib/utils';
import Notifications from './Notifications';

interface LayoutProps { children: React.ReactNode; activeTab: string; setActiveTab: (tab: string) => void; }
const GROUPS: { title: string; items: { id: string; label: string; icon: any }[] }[] = [
  { title: 'প্রধান', items: [
    { id: 'dashboard', label: 'ড্যাশবোর্ড', icon: Home }, { id: 'members', label: 'সদস্য তালিকা', icon: Users },
    { id: 'payments', label: 'জমা / রসিদ', icon: CreditCard }, { id: 'expenses', label: 'খরচ', icon: Wallet },
    { id: 'reports', label: 'হিসাব রিপোর্ট', icon: BarChart3 } ] },
  { title: 'হিসাব ও রেকর্ড', items: [
    { id: 'bulk-entry', label: 'একসাথে এন্ট্রি', icon: LayoutGrid }, { id: 'yearly-ledger', label: 'বার্ষিক খাতা', icon: BookOpen },
    { id: 'reminders', label: 'বকেয়া স্মরণ', icon: Bell }, { id: 'loan-tracker', label: 'ঋণ হিসাব', icon: PieChart },
    { id: 'google-sheets', label: 'Google Sheets', icon: FileText } ] },
  { title: 'সংগঠন', items: [
    { id: 'committee', label: 'কমিটি', icon: Award }, { id: 'events', label: 'কর্মসূচি', icon: Calendar },
    { id: 'notice-board', label: 'নোটিশ বোর্ড', icon: Bell }, { id: 'member-polls', label: 'ভোট / মতামত', icon: Vote },
    { id: 'blood-donors', label: 'রক্তদাতা', icon: Droplets }, { id: 'special-projects', label: 'বিশেষ প্রকল্প', icon: Sparkles },
    { id: 'relief-distribution', label: 'ত্রাণ বিতরণ', icon: Heart }, { id: 'digital-archive', label: 'ডিজিটাল আর্কাইভ', icon: BookOpen } ] },
  { title: 'যোগাযোগ ও অন্যান্য', items: [
    { id: 'video-meeting', label: 'ভিডিও মিটিং', icon: Video }, { id: 'communication', label: 'যোগাযোগ', icon: MessageSquare },
    { id: 'ai-copilot', label: 'AI সহকারী', icon: Sparkles }, { id: 'legacy', label: 'পেজ এডিটর / অ্যালবাম / অনুমোদন', icon: Globe },
    { id: 'settings', label: 'সেটিংস', icon: Settings } ] },
];
const ALL = GROUPS.flatMap((g) => g.items);
const DOCK = ['dashboard', 'members', 'payments', 'reports'];

export default function Layout({ children, activeTab, setActiveTab }: LayoutProps) {
  const { user, settings, logout, language, setLanguage, memberRole } = useAppContext();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const visible = (id: string) => !(memberRole === 'viewer' && ['settings', 'bulk-entry', 'legacy'].includes(id));
  const go = (id: string) => { setActiveTab(id); setIsSidebarOpen(false); setMoreOpen(false); };
  const menu = (closeSheet = false) => GROUPS.map((g) => (
    <div key={g.title} className="mb-3"><p className="px-3 pb-1 text-[11px] font-black uppercase tracking-wider text-emerald-500">{g.title}</p>
      {g.items.filter((i) => visible(i.id) && (!searchQuery || i.label.includes(searchQuery))).map((item) => (
        <button key={item.id} onClick={() => go(item.id)} className={'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold ' + (activeTab === item.id ? 'bg-emerald-700 text-white' : 'text-emerald-100 hover:bg-emerald-900')}>
          <item.icon size={18} /> {item.label}</button>))}</div>));
  return (<div className="min-h-screen bg-slate-50">
    <header className="sticky top-0 z-40 flex items-center gap-3 bg-emerald-950 px-3 py-3 text-white shadow sm:px-6">
      <button aria-label="মেনু" className="lg:hidden" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>{isSidebarOpen ? <X /> : <Menu />}</button>
      {settings?.logoURL && <img src={getImageUrl(settings.logoURL)} alt="NSWO" className="h-10 w-10 rounded-full object-cover" />}
      <div className="min-w-0 flex-1"><h1 className="truncate font-black">{settings?.orgName || 'নাছিরেরটেক সমাজকল্যাণ সংস্থা'}</h1><p className="text-xs text-emerald-300">{ALL.find((i) => i.id === activeTab)?.label || 'ড্যাশবোর্ড'} • {(memberRole || 'admin').toUpperCase()}</p></div>
      <button aria-label="ভাষা" className="rounded-full bg-emerald-900 p-2" onClick={() => setLanguage(language === 'bn' ? 'en' : 'bn')}><Languages size={18} /></button>
      <button aria-label="নোটিফিকেশন" className="rounded-full bg-emerald-900 p-2" onClick={() => setIsNotificationsOpen(true)}><Bell size={18} /></button>
      {user?.photoURL && <img src={user.photoURL} alt="" className="h-9 w-9 rounded-full" />}
      <button aria-label="লগ আউট" className="rounded-full bg-red-800 p-2" onClick={logout}><LogOut size={18} /></button>
    </header>
    <div className="mx-auto flex max-w-[1600px]">
      <aside className={(isSidebarOpen ? 'fixed inset-y-0 left-0 z-50 w-72 overflow-y-auto bg-emerald-950 p-3 pt-20 shadow-2xl ' : 'hidden ') + 'lg:sticky lg:top-[64px] lg:block lg:h-[calc(100vh-64px)] lg:w-72 lg:shrink-0 lg:overflow-y-auto lg:bg-emerald-950 lg:p-3'}>
        <label className="mb-3 flex items-center gap-2 rounded-xl bg-emerald-900 px-3 py-2 text-emerald-200"><Search size={16} /><input className="w-full bg-transparent text-sm outline-none placeholder:text-emerald-400" placeholder="মেনু খুঁজুন" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /></label>
        {menu()}
        <p className="mt-4 flex items-center gap-2 px-3 text-xs text-emerald-400"><Shield size={14} /> {user?.email || ''}</p>
      </aside>
      <main className="min-w-0 flex-1 p-3 pb-24 sm:p-6 lg:pb-8">{children}</main>
    </div>
    {moreOpen && <div className="fixed inset-0 z-[60] bg-black/50 lg:hidden" onClick={() => setMoreOpen(false)}>
      <div className="absolute inset-x-0 bottom-0 max-h-[82vh] overflow-y-auto rounded-t-3xl bg-emerald-950 p-4 pb-24" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-center justify-between text-white"><h2 className="font-black">আরও মেনু</h2><button aria-label="বন্ধ করুন" onClick={() => setMoreOpen(false)}><X /></button></div>
        {menu(true)}</div></div>}
    <nav className="fixed inset-x-0 bottom-0 z-[70] grid grid-cols-5 border-t bg-white/95 shadow-[0_-4px_20px_rgba(0,0,0,0.12)] backdrop-blur lg:hidden">
      {DOCK.map((id) => { const item = ALL.find((i) => i.id === id)!; return <button key={id} onClick={() => go(id)} className={'flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold ' + (activeTab === id ? 'text-emerald-700' : 'text-slate-500')}><item.icon size={21} />{item.label.split(' /')[0]}</button>; })}
      <button onClick={() => setMoreOpen(true)} className={'flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold ' + (moreOpen || !DOCK.includes(activeTab) ? 'text-emerald-700' : 'text-slate-500')}><LayoutGrid size={21} />আরও</button>
    </nav>
    <Notifications isOpen={isNotificationsOpen} onClose={() => setIsNotificationsOpen(false)} />
  </div>);
}
