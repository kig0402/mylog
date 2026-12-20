import React, { useMemo, useState } from 'react';
import { MainTab } from './types';
import { AppProvider, useApp } from './context/AppContext';
import { buildCareAlerts } from './utils/care';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { DesktopSidebar } from './components/DesktopSidebar';
import { SettingsModal } from './components/SettingsModal';
import { InventoryTab } from './components/inventory/InventoryTab';
import { CarTab } from './components/car/CarTab';
import { CareTab } from './components/care/CareTab';
import { StatsTab } from './components/stats/StatsTab';

const AppShell: React.FC = () => {
  const { data, toast } = useApp();
  const [activeTab, setActiveTab] = useState<MainTab>('inventory');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const careAlertCount = useMemo(() => buildCareAlerts(data).length, [data]);

  return (
    <div className="min-h-screen bg-surface-light dark:bg-surface-dark text-slate-900 dark:text-slate-100 md:flex">
      {/* MacBook / PC Left Sidebar */}
      <DesktopSidebar
        activeTab={activeTab}
        onChange={setActiveTab}
        careAlertCount={careAlertCount}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Header */}
        <Header
          activeTab={activeTab}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="w-full max-w-lg md:max-w-5xl mx-auto px-4 pt-3.5 pb-nav-safe md:px-8 md:py-7">
          {activeTab === 'inventory' && <InventoryTab />}
          {activeTab === 'car' && <CarTab />}
          {activeTab === 'care' && <CareTab />}
          {activeTab === 'stats' && <StatsTab />}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <BottomNav
        activeTab={activeTab}
        onChange={setActiveTab}
        careAlertCount={careAlertCount}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:right-6 bottom-[calc(84px+env(safe-area-inset-bottom,0px))] md:bottom-6 z-50 px-4 py-2.5 rounded-2xl bg-slate-900/95 dark:bg-slate-100/95 text-white dark:text-slate-900 text-xs font-semibold shadow-xl whitespace-nowrap pointer-events-none">
          {toast}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
