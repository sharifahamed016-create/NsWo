import { useEffect, useState } from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import MembersList from './components/Members/MembersList';
import PaymentsList from './components/Payments/PaymentsList';
import ExpensesList from './components/Expenses/ExpensesList';
import YearlyLedger from './components/YearlyLedger';
import EventsList from './components/Events/EventsList';
import BloodDonorsList from './components/BloodDonorsList';
import NoticeBoard from './components/NoticeBoard';
import MemberPolls from './components/MemberPolls';
import LoanTracker from './components/LoanTracker';
import SpecialProjects from './components/SpecialProjects';
import ReliefDistribution from './components/ReliefDistribution';
import DigitalArchive from './components/DigitalArchive';
import DueRemindersList from './components/DueRemindersList';
import Reports from './components/Reports/Reports';
import Settings from './components/Settings';
import Login from './components/Login';
import AiCopilot from './components/AiCopilot';
import VideoMeeting from './components/VideoMeeting';
import Committee from './components/Committee';
import GoogleSheetsSync from './components/GoogleSheetsSync';
import BulkEntry from './components/BulkEntry';
import Communication from './components/Communication';
import CollectionPortal from './components/Payments/CollectionPortal';
import { AccountReportPanel, EmailLinkLogin, InstallPrompt, LegacyAdminPanel, PinPortal, PublicPortal } from './components/LegacyFeatures';
import { Loader2 } from 'lucide-react';

function MainApp() {
  const { user, loading, settings, memberRole } = useAppContext();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [portal, setPortal] = useState<'public' | 'pin' | null>(() => window.location.hash.includes('public') ? 'public' : window.location.hash.includes('pin') ? 'pin' : null);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => { const t = setTimeout(() => setTimedOut(true), 8000); return () => clearTimeout(t); }, []);
  const goPortal = (p: 'public' | 'pin' | null) => { setPortal(p); window.location.hash = p ? '/' + p : ''; };
  if (portal === 'public') return <><PublicPortal onBack={() => goPortal(null)} /><InstallPrompt /></>;
  if (portal === 'pin') return <><PinPortal onBack={() => goPortal(null)} /><InstallPrompt /></>;
  if (loading && !timedOut) {
    return (<div className="min-h-screen bg-emerald-950 flex flex-col items-center justify-center p-6 text-white text-center">
      <Loader2 className="animate-spin mb-4" size={48} />
      <h2 className="text-2xl font-black">{settings?.orgName || 'নাছিরেরটেক সমাজকল্যাণ সংস্থা'}</h2>
      <p className="text-emerald-400 mt-2">অনুরোধ প্রক্রিয়াধীন...</p>
      <button className="mt-6 rounded-xl bg-amber-500 px-4 py-2 font-bold text-emerald-950" onClick={() => goPortal('public')}>🌐 পাবলিক মেম্বার পোর্টাল দেখুন</button>
    </div>);
  }
  const isPortal = window.location.pathname.endsWith('/collection') || window.location.search.includes('portal=true');
  if (isPortal) return <CollectionPortal />;
  if (!user) return (<div className="min-h-screen bg-emerald-950 pb-10"><Login />
    <div className="mx-auto -mt-4 max-w-md space-y-3 px-4">
      <button className="w-full rounded-2xl bg-amber-500 py-3.5 font-black text-emerald-950 shadow" onClick={() => goPortal('public')}>🌐 পাবলিক মেম্বার পোর্টাল</button>
      <button className="w-full rounded-2xl bg-white py-3.5 font-black text-emerald-950 shadow" onClick={() => goPortal('pin')}>🔑 মডারেটর / সদস্য PIN পোর্টাল</button>
      <EmailLinkLogin />
    </div><InstallPrompt /></div>);
  const renderContent = () => {
    if (memberRole === 'viewer' && ['settings', 'bulk-entry', 'legacy'].includes(activeTab)) return <Dashboard setActiveTab={setActiveTab} />;
    switch (activeTab) {
      case 'dashboard': return <Dashboard setActiveTab={setActiveTab} />;
      case 'members': return <MembersList />;
      case 'payments': return <PaymentsList />;
      case 'bulk-entry': return <BulkEntry />;
      case 'expenses': return <ExpensesList />;
      case 'yearly-ledger': return <YearlyLedger />;
      case 'events': return <EventsList />;
      case 'video-meeting': return <VideoMeeting />;
      case 'digital-archive': return <DigitalArchive />;
      case 'committee': return <Committee />;
      case 'communication': return <Communication />;
      case 'blood-donors': return <BloodDonorsList />;
      case 'notice-board': return <NoticeBoard />;
      case 'member-polls': return <MemberPolls />;
      case 'loan-tracker': return <LoanTracker />;
      case 'special-projects': return <SpecialProjects />;
      case 'relief-distribution': return <ReliefDistribution />;
      case 'reminders': return <DueRemindersList />;
      case 'reports': return <div className="space-y-4"><Reports /><AccountReportPanel /></div>;
      case 'ai-copilot': return <AiCopilot />;
      case 'google-sheets': return <GoogleSheetsSync />;
      case 'legacy': return <LegacyAdminPanel />;
      case 'settings': return <div className="space-y-4"><Settings /><LegacyAdminPanel /></div>;
      default: return <Dashboard setActiveTab={setActiveTab} />;
    }
  };
  return <><Layout activeTab={activeTab} setActiveTab={setActiveTab}>{renderContent()}</Layout><InstallPrompt /></>;
}
export default function App() { return <AppProvider><MainApp /></AppProvider>; }
