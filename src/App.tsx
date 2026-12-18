import React, { useEffect, useState } from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import MembersList from './components/Members/MembersList';
import PaymentsList from './components/Payments/PaymentsList';
import ExpensesList from './components/Expenses/ExpensesList';
import EventsList from './components/Events/EventsList';
import Reports from './components/Reports/Reports';
import Settings from './components/Settings';
import Login from './components/Login';
import BloodDonorsList from './components/BloodDonors/BloodDonorsList';
import NoticeBoard from './components/NoticeBoard';
import MemberPolls from './components/MemberPolls';
import LoanTracker from './components/LoanTracker';
import DueRemindersList from './components/DueReminders/DueRemindersList';
import AiCopilot from './components/AiCopilot';
import GoogleSheetsSync from './components/GoogleSheetsSync';
import YearlyLedger from './components/YearlyLedger/YearlyLedger';
import SpecialProjects from './components/SpecialProjects';
import ReliefDistribution from './components/ReliefDistribution';
import DigitalArchive from './components/DigitalArchive';
import CollectionPortal from './components/CollectionPortal';
import { AccountReportPanel, EmailLinkLogin, InstallPrompt, LegacyAdminPanel, PinPortal, PublicPortal } from './components/LegacyFeatures';

function MainApp() {
  const { user, loading, settings } = useAppContext();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [portal, setPortal] = useState<'public' | 'pin' | null>(() => window.location.hash.includes('public') ? 'public' : window.location.hash.includes('pin') ? 'pin' : null);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => { const t = setTimeout(() => setTimedOut(true), 8000); return () => clearTimeout(t); }, []);
  const goPortal = (p: 'public' | 'pin' | null) => { setPortal(p); window.location.hash = p ? '/' + p : ''; };
  if (portal === 'public') return <><PublicPortal onBack={() => goPortal(null)} /><InstallPrompt /></>;
  if (portal === 'pin') return <><PinPortal onBack={() => goPortal(null)} /><InstallPrompt /></>;
  if (loading && !timedOut) {
    return (<div className="min-h-screen bg-emerald-950 flex flex-col items-center justify-center p-6 text-white text-center">
      <div className="w-16 h-16 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin mb-6" />
      <h2 className="text-2xl font-black tracking-tight">{settings?.orgName || 'নাছিরেরটেক সমাজকল্যাণ সংস্থা'}</h2>
      <p className="text-emerald-400 mt-2 font-medium">অনুরোধ প্রক্রিয়াধীন...</p>
      <button className="mt-6 rounded-xl bg-amber-500 px-4 py-2 font-bold text-emerald-950" onClick={() => goPortal('public')}>🌐 পাবলিক মেম্বার পোর্টাল দেখুন</button>
    </div>);
  }
  if (window.location.pathname.endsWith('/collection') || window.location.search.includes('portal=true')) return <CollectionPortal />;
  if (!user) return (<div className="min-h-screen bg-emerald-950 pb-10"><Login />
    <div className="mx-auto -mt-4 max-w-md space-y-3 px-4">
      <button className="w-full rounded-2xl bg-amber-500 py-3.5 font-black text-emerald-950 shadow" onClick={() => goPortal('public')}>🌐 পাবলিক মেম্বার পোর্টাল</button>
      <button className="w-full rounded-2xl bg-white py-3.5 font-black text-emerald-950 shadow" onClick={() => goPortal('pin')}>🔑 মডারেটর / সদস্য PIN পোর্টাল</button>
      <EmailLinkLogin />
    </div><InstallPrompt /></div>);
  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard setActiveTab={setActiveTab} />;
      case 'members': return <MembersList />;
      case 'payments': return <PaymentsList />;
      case 'expenses': return <ExpensesList />;
      case 'events': return <EventsList />;
      case 'blood': return <BloodDonorsList />;
      case 'notices': return <NoticeBoard />;
      case 'polls': return <MemberPolls />;
      case 'loans': return <LoanTracker />;
      case 'dues': return <DueRemindersList />;
      case 'projects': return <SpecialProjects />;
      case 'relief': return <ReliefDistribution />;
      case 'archive': return <DigitalArchive />;
      case 'yearly': return <YearlyLedger />;
      case 'reports': return <div className="space-y-4"><Reports /><AccountReportPanel /></div>;
      case 'sheets': return <GoogleSheetsSync />;
      case 'copilot': return <AiCopilot />;
      case 'legacy': return <LegacyAdminPanel />;
      case 'settings': return <div className="space-y-4"><Settings /><LegacyAdminPanel /></div>;
      default: return <Dashboard setActiveTab={setActiveTab} />;
    }
  };
  return <><Layout activeTab={activeTab} setActiveTab={setActiveTab}>{renderContent()}</Layout><InstallPrompt /></>;
}
export default function App() { return <AppProvider><MainApp /></AppProvider>; }
