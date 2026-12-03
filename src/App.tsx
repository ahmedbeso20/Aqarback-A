import React, { useCallback, useEffect, useState } from 'react';
import {
  Code2,
  Home,
  ListChecks,
  MapPin,
  User,
} from 'lucide-react';
import { AccountScreen, FlutterExportScreen } from './components/AccountAndFlutterScreens';
import { LoginScreen, RegisterScreen, WelcomeScreen } from './components/AuthScreens';
import { GpsMapScreen } from './components/GpsMapScreen';
import { ActionSelectScreen, HomeScreen } from './components/HomeAndActionScreens';
import { RequestsListScreen, TrackRequestScreen } from './components/RequestsScreens';
import { ResaleScreen } from './components/ResaleScreen';
import { ReturnWizardScreens } from './components/ReturnWizardScreens';
import { api } from './services/api';
import type {
  PropertyItem,
  PropertyRequest,
  ResaleOffer,
  ReturnDraft,
  ScreenId,
  UserProfile,
} from './types';
import { DEVELOPER_OPTIONS, RETURN_REASONS } from './utils/domain';

function createInitialDraft(prop?: PropertyItem): ReturnDraft {
  return {
    propertyId: prop?.id ?? 0,
    developerName: prop?.developerName ?? DEVELOPER_OPTIONS[0],
    paidAmount: prop?.paidAmount ?? 2100000,
    contractDate: prop?.contractDate ?? '2023-03-15',
    returnReason: RETURN_REASONS[0],
    notes: '',
    latitude: prop?.latitude ?? 30.0444,
    longitude: prop?.longitude ?? 30.9821,
    gpsAddress: prop?.gpsAddress ?? 'الشيخ زايد - بالم هيلز، الجيزة',
    documents: {
      sale_contract: {
        uploaded: true,
        fileName: `عقد_البيع_${prop?.unitCode ?? '12-407'}.pdf`,
        fileSizeKb: 840,
      },
      payment_receipts: { uploaded: false, fileName: '', fileSizeKb: 0 },
      national_id: { uploaded: false, fileName: '', fileSizeKb: 0 },
    },
    declarationAccepted: true,
  };
}

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('welcome');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [requests, setRequests] = useState<PropertyRequest[]>([]);
  const [offers, setOffers] = useState<ResaleOffer[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);

  const [selectedPropertyId, setSelectedPropertyId] = useState<number>(0);
  const [selectedAction, setSelectedAction] = useState<'return' | 'resale'>('return');
  const [returnDraft, setReturnDraft] = useState<ReturnDraft>(() => createInitialDraft());
  const [activeRequestId, setActiveRequestId] = useState<number | null>(null);
  const [gpsFocusPropertyId, setGpsFocusPropertyId] = useState<number | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    setLoadingWorkspace(true);
    try {
      const [propsRes, reqsRes, offersRes] = await Promise.all([
        api.getProperties(),
        api.getRequests(),
        api.getOffers(),
      ]);
      setProperties(propsRes.properties);
      setRequests(reqsRes.requests);
      setOffers(offersRes.offers);
      if (propsRes.properties.length > 0) {
        setSelectedPropertyId((prev) => prev || propsRes.properties[0].id);
      }
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  const handleAuthSuccess = useCallback(
    async (authedUser: UserProfile) => {
      setUser(authedUser);
      setScreen('home');
      await loadWorkspaceData();
    },
    [loadWorkspaceData]
  );

  const handleDemoLogin = useCallback(async () => {
    setLoadingDemo(true);
    try {
      const { user: demoUser } = await api.demoLogin();
      await handleAuthSuccess(demoUser);
    } finally {
      setLoadingDemo(false);
    }
  }, [handleAuthSuccess]);

  // Support ?autostart=1 to jump directly into the live signed-in workspace
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      void handleDemoLogin();
    }
  }, [handleDemoLogin]);

  function openActionFlow(action: 'return' | 'resale', propertyId?: number) {
    const targetId =
      propertyId ??
      (action === 'resale'
        ? properties.find((p) => p.status === 'for_sale')?.id ?? properties[0]?.id
        : properties[0]?.id) ??
      0;
    const targetProp = properties.find((p) => p.id === targetId) ?? properties[0];
    setSelectedPropertyId(targetId);
    setSelectedAction(action);
    if (targetProp) {
      setReturnDraft(createInitialDraft(targetProp));
    }
    setScreen('action-select');
  }

  function continueFromActionSelect() {
    const targetProp = properties.find((p) => p.id === selectedPropertyId) ?? properties[0];
    if (selectedAction === 'return') {
      if (targetProp) {
        setReturnDraft(createInitialDraft(targetProp));
      }
      setScreen('return-step-1');
    } else {
      setScreen('resale');
    }
  }

  async function handleLogout() {
    await api.logout();
    setUser(null);
    setProperties([]);
    setRequests([]);
    setOffers([]);
    setScreen('welcome');
  }

  // Unauthenticated Screens (Screens 1, 2, 3)
  if (!user || screen === 'welcome' || screen === 'register' || screen === 'login') {
    if (screen === 'register') {
      return (
        <RegisterScreen
          onBack={() => setScreen('welcome')}
          onGoLogin={() => setScreen('login')}
          onSuccess={handleAuthSuccess}
        />
      );
    }
    if (screen === 'login') {
      return (
        <LoginScreen
          onBack={() => setScreen('welcome')}
          onGoRegister={() => setScreen('register')}
          onSuccess={handleAuthSuccess}
        />
      );
    }
    return (
      <WelcomeScreen
        onStartRegister={() => setScreen('register')}
        onStartLogin={() => setScreen('login')}
        onDemoLogin={handleDemoLogin}
        loadingDemo={loadingDemo}
      />
    );
  }

  const activeProperty = properties.find((p) => p.id === selectedPropertyId) ?? properties[0];
  const activeRequest = requests.find((r) => r.id === activeRequestId) ?? requests[0];

  const isNavHome =
    screen === 'home' ||
    screen === 'action-select' ||
    screen === 'return-step-1' ||
    screen === 'return-step-2' ||
    screen === 'return-step-3' ||
    screen === 'resale';
  const isNavRequests = screen === 'requests' || screen === 'request-detail';
  const isNavGps = screen === 'gps-map';
  const isNavAccount = screen === 'account';
  const isNavFlutter = screen === 'flutter-export';

  const navItems = [
    { id: 'home' as const, label: 'الرئيسية', icon: Home, active: isNavHome },
    { id: 'requests' as const, label: 'طلباتي', icon: ListChecks, active: isNavRequests },
    { id: 'gps-map' as const, label: 'خريطة GPS', icon: MapPin, active: isNavGps },
    { id: 'account' as const, label: 'حسابي', icon: User, active: isNavAccount },
    { id: 'flutter-export' as const, label: 'كود Flutter', icon: Code2, active: isNavFlutter },
  ];

  return (
    <div className="min-h-screen bg-[#F3F7F6] text-[#0D2C33] flex flex-col lg:flex-row">
      {/* Desktop Persistent RTL Sidebar (Full-Viewport Application — No Phone Frame!) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 lg:shrink-0 bg-white border-l border-[#DFECEA] p-5 justify-between sticky top-0 h-screen">
        <div className="space-y-8">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => setScreen('home')}
            className="flex items-center gap-3 px-2 cursor-pointer"
          >
            <span className="w-11 h-11 rounded-2xl bg-[#FF7843] flex items-center justify-center shadow-xs shrink-0">
              <Home className="w-6 h-6 text-[#0D2C33]" />
            </span>
            <span className="font-display text-2xl font-extrabold text-[#0D4A56] tracking-tight whitespace-nowrap">
              Aqar-Back
            </span>
          </button>

          {/* Navigation Links */}
          <nav aria-label="التنقل الرئيسي" className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScreen(item.id)}
                  className={`w-full min-h-[48px] px-4 rounded-2xl flex items-center gap-3 font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap ${
                    item.active
                      ? 'bg-[#E1F3F0] text-[#0D4A56]'
                      : 'text-[#5A7177] hover:bg-[#F3F7F6] hover:text-[#0D2C33]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Footer Card */}
        <button
          type="button"
          onClick={() => setScreen('account')}
          className="w-full p-3.5 rounded-2xl bg-[#F4F8F7] hover:bg-[#E1F3F0]/60 flex items-center gap-3 transition-colors cursor-pointer text-right"
        >
          <span className="w-10 h-10 rounded-full bg-[#FDECE4] text-[#B84517] font-display font-bold flex items-center justify-center shrink-0">
            {user.fullName.charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="font-display font-bold text-sm text-[#0D2C33] truncate">{user.fullName}</p>
            <p className="text-xs text-[#5A7177] truncate" dir="ltr">
              {user.email}
            </p>
          </div>
        </button>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 pb-24 lg:pb-10">
        <div className="max-w-5xl mx-auto">
          {loadingWorkspace && properties.length === 0 ? (
            <div className="space-y-5 animate-pulse">
              <div className="h-10 w-56 bg-[#DCE8E6] rounded-2xl" />
              <div className="h-44 bg-[#DCE8E6] rounded-3xl" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-36 bg-white rounded-3xl border border-[#DFECEA]" />
                <div className="h-36 bg-white rounded-3xl border border-[#DFECEA]" />
              </div>
            </div>
          ) : (
            <>
              {screen === 'home' && (
                <HomeScreen
                  user={user}
                  properties={properties}
                  requests={requests}
                  onStartAction={openActionFlow}
                  onOpenRequests={() => setScreen('requests')}
                  onOpenAccount={() => setScreen('account')}
                  onOpenGpsMap={(propId) => {
                    setGpsFocusPropertyId(propId ?? null);
                    setScreen('gps-map');
                  }}
                  onPropertyAdded={(prop) => setProperties((prev) => [prop, ...prev])}
                />
              )}

              {screen === 'action-select' && (
                <ActionSelectScreen
                  properties={properties}
                  selectedPropertyId={selectedPropertyId}
                  selectedAction={selectedAction}
                  onSelectProperty={(id) => {
                    setSelectedPropertyId(id);
                    const p = properties.find((item) => item.id === id);
                    if (p) setReturnDraft(createInitialDraft(p));
                  }}
                  onSelectAction={setSelectedAction}
                  onBack={() => setScreen('home')}
                  onContinue={continueFromActionSelect}
                />
              )}

              {(screen === 'return-step-1' ||
                screen === 'return-step-2' ||
                screen === 'return-step-3') &&
                activeProperty && (
                  <ReturnWizardScreens
                    step={screen === 'return-step-1' ? 1 : screen === 'return-step-2' ? 2 : 3}
                    property={activeProperty}
                    draft={returnDraft}
                    onChangeDraft={setReturnDraft}
                    onGoStep={(s) =>
                      setScreen(s === 1 ? 'return-step-1' : s === 2 ? 'return-step-2' : 'return-step-3')
                    }
                    onBackToAction={() => setScreen('action-select')}
                    onSubmitted={async (createdReq) => {
                      await loadWorkspaceData();
                      setActiveRequestId(createdReq.id);
                      setScreen('request-detail');
                    }}
                  />
                )}

              {screen === 'resale' && activeProperty && (
                <ResaleScreen
                  property={activeProperty}
                  offers={offers}
                  onBack={() => setScreen('action-select')}
                  onPublished={async (createdReq) => {
                    await loadWorkspaceData();
                    setActiveRequestId(createdReq.id);
                    setScreen('request-detail');
                  }}
                  onOfferAccepted={loadWorkspaceData}
                />
              )}

              {screen === 'requests' && (
                <RequestsListScreen
                  requests={requests}
                  onSelectRequest={(reqId) => {
                    setActiveRequestId(reqId);
                    setScreen('request-detail');
                  }}
                  onStartNewReturn={() => openActionFlow('return')}
                />
              )}

              {screen === 'request-detail' && activeRequest && (
                <TrackRequestScreen
                  request={activeRequest}
                  onBack={() => setScreen('requests')}
                  onRequestUpdated={(updated) => {
                    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
                    void loadWorkspaceData();
                  }}
                  onOpenGpsMap={(propId) => {
                    setGpsFocusPropertyId(propId);
                    setScreen('gps-map');
                  }}
                />
              )}

              {screen === 'gps-map' && (
                <GpsMapScreen
                  properties={properties}
                  initialPropertyId={gpsFocusPropertyId}
                  onPropertyUpdated={(updated) =>
                    setProperties((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
                  }
                />
              )}

              {screen === 'account' && (
                <AccountScreen
                  user={user}
                  onUserUpdated={setUser}
                  onOpenFlutterExport={() => setScreen('flutter-export')}
                  onLogout={handleLogout}
                />
              )}

              {screen === 'flutter-export' && <FlutterExportScreen />}
            </>
          )}
        </div>
      </main>

      {/* Mobile Compact Bottom Tab Bar matching PDF Screens 4, 10, 12 */}
      <nav
        aria-label="التنقل السفلي"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DCE8E6] px-2 py-1.5"
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {navItems.slice(0, 4).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                className={`min-h-[48px] rounded-2xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-display font-bold transition-colors cursor-pointer ${
                  item.active ? 'bg-[#E1F3F0] text-[#0D4A56]' : 'text-[#5A7177]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
