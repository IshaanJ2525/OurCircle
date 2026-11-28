import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { signOutAndUnregister } from './lib/push';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import { BellRing, WifiOff } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import {
  ensurePersonalSoloCircle,
  ensureUserProfile,
  switchActiveCircle,
  syncUserCircleEntry,
} from './lib/familyService';
import { triggerBrowserNotification } from './lib/utils';
import { useOnlineStatus } from './hooks/usePWA';
import { useTheme } from './hooks/useTheme';
import {
  ChatMessage,
  CreditCard,
  Family,
  FamilyEvent,
  FamilyExpense,
  FamilyMember,
  FamilyTask,
  GroceryItem,
  MealPlan,
  UserCircleMembership,
  UserProfile,
} from './types/family';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandLogo } from './components/BrandLogo';
import { LoginView } from './components/LoginView';
import { TopBar } from './components/TopBar';
import { AppDrawer } from './components/AppDrawer';
import { SearchSheet } from './components/SearchSheet';
import { BottomNav, NavTab } from './components/BottomNav';
import { HomeBentoView } from './components/HomeBentoView';
import { ScheduleView } from './components/ScheduleView';
import { ListsView } from './components/ListsView';
import { ChatView } from './components/ChatView';
import { FinanceView } from './components/FinanceView';
import { FamilySheet } from './components/FamilySheet';
import { CreateCircleModal } from './components/CreateCircleModal';
import { WalkthroughModal } from './components/WalkthroughModal';

const walkthroughKey = (uid: string) => `ourcircle_walkthrough_done_${uid}`;

function AppShell() {
  const { theme, setTheme, toggleTheme } = useTheme();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [circles, setCircles] = useState<UserCircleMembership[]>([]);
  const [bootstrappingSolo, setBootstrappingSolo] = useState(false);

  const [family, setFamily] = useState<Family | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [events, setEvents] = useState<FamilyEvent[]>([]);
  const [meals, setMeals] = useState<MealPlan[]>([]);
  const [groceries, setGroceries] = useState<GroceryItem[]>([]);
  const [tasks, setTasks] = useState<FamilyTask[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [expenses, setExpenses] = useState<FamilyExpense[]>([]);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [familySheetOpen, setFamilySheetOpen] = useState(false);
  const [createCircleModal, setCreateCircleModal] = useState<{
    open: boolean;
    mode: 'create' | 'join';
  }>({ open: false, mode: 'create' });
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [seenMsgCount, setSeenMsgCount] = useState(0);

  const isOnline = useOnlineStatus();
  const prevTaskNudgesRef = useRef<Map<string, number>>(new Map());
  const initialTasksLoadedRef = useRef(false);
  const walkthroughCheckedUidRef = useRef<string>('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setProfileLoading(true);
        await ensureUserProfile(nextUser);
      } else {
        setUserProfile(null);
        setCircles([]);
        setProfileLoading(false);
        setWalkthroughOpen(false);
        walkthroughCheckedUidRef.current = '';
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    const path = `users/${user.uid}`;
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
        setProfileLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsub;
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady || !user) return;
    const path = `users/${user.uid}/circles`;
    const unsub = onSnapshot(
      query(collection(db, 'users', user.uid, 'circles'), orderBy('joinedAt', 'asc')),
      (snap) => {
        setCircles(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<UserCircleMembership, 'id'>),
          }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.GET, path)
    );
    return unsub;
  }, [authReady, user]);

  const familyId = userProfile?.familyId || '';
  const activeUserId = user?.uid || '';

  // Automatically drop new users into their personal Solo space without forcing setup
  useEffect(() => {
    if (!authReady || !user || profileLoading || familyId) {
      setBootstrappingSolo(false);
      return;
    }
    let cancelled = false;
    setBootstrappingSolo(true);
    ensurePersonalSoloCircle(user)
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setBootstrappingSolo(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, user, profileLoading, familyId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (user && familyId) {
          setSearchOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user, familyId]);

  useEffect(() => {
    if (!authReady || !user || !familyId) {
      setFamily(null);
      setMembers([]);
      setEvents([]);
      setMeals([]);
      setGroceries([]);
      setTasks([]);
      setMessages([]);
      setCards([]);
      setExpenses([]);
      initialTasksLoadedRef.current = false;
      prevTaskNudgesRef.current.clear();
      return;
    }

    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        doc(db, 'families', familyId),
        (snap) => {
          if (snap.exists()) {
            setFamily({ id: snap.id, ...(snap.data() as Omit<Family, 'id'>) });
          } else {
            setFamily(null);
          }
        },
        (error) => handleFirestoreError(error, OperationType.GET, `families/${familyId}`)
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'families', familyId, 'members'),
        (snap) => {
          setMembers(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<FamilyMember, 'id'>),
            }))
          );
        },
        (error) =>
          handleFirestoreError(error, OperationType.GET, `families/${familyId}/members`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'events'), orderBy('date', 'asc')),
        (snap) => {
          setEvents(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<FamilyEvent, 'id'>),
            }))
          );
        },
        (error) =>
          handleFirestoreError(error, OperationType.GET, `families/${familyId}/events`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'meals'), orderBy('date', 'asc')),
        (snap) => {
          setMeals(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<MealPlan, 'id'>),
            }))
          );
        },
        (error) =>
          handleFirestoreError(error, OperationType.GET, `families/${familyId}/meals`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'groceries'), orderBy('createdAt', 'desc')),
        (snap) => {
          setGroceries(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<GroceryItem, 'id'>),
            }))
          );
        },
        (error) =>
          handleFirestoreError(error, OperationType.GET, `families/${familyId}/groceries`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'tasks'), orderBy('createdAt', 'desc')),
        (snap) => {
          const nextTasks = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FamilyTask, 'id'>),
          }));

          if (initialTasksLoadedRef.current) {
            nextTasks.forEach((t) => {
              const prevCount = prevTaskNudgesRef.current.get(t.id) ?? t.nudgeCount;
              if (t.nudgeCount > prevCount) {
                const isForMe =
                  t.assigneeId === user.uid || t.assigneeId === 'everyone';
                const notice = `${t.lastNudgeByName || 'OurCircle'} sent a reminder: ${t.title}`;
                if (isForMe) {
                  triggerBrowserNotification('OurCircle Reminder', notice);
                }
                setToastMsg(notice);
              }
            });
          } else {
            initialTasksLoadedRef.current = true;
          }

          const nextMap = new Map<string, number>();
          nextTasks.forEach((t) => nextMap.set(t.id, t.nudgeCount));
          prevTaskNudgesRef.current = nextMap;

          setTasks(nextTasks);
        },
        (error) =>
          handleFirestoreError(error, OperationType.GET, `families/${familyId}/tasks`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'messages'), orderBy('createdAt', 'asc')),
        (snap) => {
          setMessages(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<ChatMessage, 'id'>),
            }))
          );
        },
        (error) =>
          handleFirestoreError(error, OperationType.GET, `families/${familyId}/messages`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'cards'), orderBy('createdAt', 'asc')),
        (snap) => {
          setCards(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<CreditCard, 'id'>),
            }))
          );
        },
        (error) =>
          handleFirestoreError(error, OperationType.GET, `families/${familyId}/cards`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'families', familyId, 'expenses'), orderBy('date', 'desc')),
        (snap) => {
          setExpenses(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<FamilyExpense, 'id'>),
            }))
          );
        },
        (error) =>
          handleFirestoreError(error, OperationType.GET, `families/${familyId}/expenses`)
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, user, familyId]);

  const currentMember = useMemo(
    () => members.find((m) => m.uid === activeUserId),
    [members, activeUserId]
  );

  // Backfill / sync /users/{uid}/circles/{familyId} for legacy or updated circles
  useEffect(() => {
    if (!user || !family || !currentMember) return;
    const expectedType = family.circleType || 'family';
    const existing = circles.find((c) => c.circleId === family.id);
    if (
      !existing ||
      existing.name !== family.name ||
      existing.circleType !== expectedType ||
      existing.avatarColor !== currentMember.avatarColor
    ) {
      void syncUserCircleEntry({
        uid: user.uid,
        circleId: family.id,
        name: family.name,
        circleType: expectedType,
        role: currentMember.role,
        avatarColor: currentMember.avatarColor,
      });
    }
  }, [user, family, currentMember, circles]);

  // Show interactive feature walkthrough once per account (skippable anytime)
  useEffect(() => {
    if (!user || !family) return;
    if (walkthroughCheckedUidRef.current === user.uid) return;
    walkthroughCheckedUidRef.current = user.uid;
    try {
      const done = window.localStorage.getItem(walkthroughKey(user.uid));
      if (!done) {
        setWalkthroughOpen(true);
      }
    } catch {
      // ignore storage access issues
    }
  }, [user, family]);

  useEffect(() => {
    if (activeTab === 'chat') {
      setSeenMsgCount(messages.length);
    }
  }, [activeTab, messages.length]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(''), 4500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const openGroceriesCount = useMemo(
    () => groceries.filter((g) => !g.checked).length,
    [groceries]
  );
  const openTasksCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks]
  );
  const unreadChatCount =
    family?.circleType === 'solo' || activeTab === 'chat'
      ? 0
      : Math.max(0, messages.length - seenMsgCount);

  const handleFinishWalkthrough = () => {
    setWalkthroughOpen(false);
    if (user) {
      try {
        window.localStorage.setItem(walkthroughKey(user.uid), '1');
      } catch {
        // ignore storage access issues
      }
    }
  };

  const handleSelectCircle = async (circleId: string) => {
    if (!user || !circleId || circleId === familyId) return;
    setSeenMsgCount(0);
    await switchActiveCircle(user.uid, circleId);
    const matched = circles.find((c) => c.circleId === circleId);
    if (matched) {
      setToastMsg(`Switched to ${matched.name}`);
    }
  };

  const handleSignOut = async () => {
    setFamilySheetOpen(false);
    setDrawerOpen(false);
    setSearchOpen(false);
    setCreateCircleModal({ open: false, mode: 'create' });
    setWalkthroughOpen(false);
    await signOutAndUnregister();
  };

  if (!authReady || (user && profileLoading)) {
    return (
      <div className="h-dvh overflow-hidden w-full max-w-[430px] mx-auto app-canvas md:border-x md:border-[#E6E6E4] dark:md:border-[#26272C] flex items-center justify-center">
        <div className="liquid-glass-pill px-5 py-3.5 flex items-center gap-3 text-[#1D1D1F] dark:text-[#F5F5F7] text-sm font-medium">
          <BrandLogo size="md" />
          <span>Loading OurCircle...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView theme={theme} onToggleTheme={toggleTheme} />;
  }

  if (!familyId || bootstrappingSolo || !family) {
    return (
      <div className="h-dvh overflow-hidden w-full max-w-[430px] mx-auto app-canvas md:border-x md:border-[#E6E6E4] dark:md:border-[#26272C] flex items-center justify-center p-6">
        <div className="liquid-glass-pill px-5 py-3.5 flex items-center gap-3 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] font-medium">
          <BrandLogo size="sm" />
          <span>{bootstrappingSolo || !familyId ? 'Preparing your space...' : 'Syncing your circle...'}</span>
        </div>
      </div>
    );
  }

  const mainScrollClass =
    activeTab === 'chat'
      ? 'flex-1 min-h-0 overflow-hidden px-4 pt-3 pb-[84px]'
      : activeTab === 'home'
        ? 'flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-4 pt-3 pb-[136px]'
        : 'flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-4 pt-3 pb-[88px]';

  return (
    <div className="h-dvh overflow-hidden w-full max-w-[430px] mx-auto app-canvas md:border-x md:border-[#E6E6E4] dark:md:border-[#26272C] flex flex-col relative">
      <TopBar
        family={family}
        circles={circles}
        currentMember={currentMember}
        userEmail={user.email || ''}
        isOnline={isOnline}
        onSelectCircle={(cid) => void handleSelectCircle(cid)}
        onOpenCreateCircle={(mode) => setCreateCircleModal({ open: true, mode })}
        onOpenDrawer={() => setDrawerOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenFamilySheet={() => setFamilySheetOpen(true)}
        onSignOut={() => void handleSignOut()}
      />

      {!isOnline && (
        <div className="shrink-0 mx-4 mt-2.5 squircle-icon bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3.5 py-2 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline mode — edits are saved locally and sync once online.</span>
        </div>
      )}

      {/* Live Reminder Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.25 }}
            className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-[398px] liquid-glass-pill px-4 py-3 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 min-w-0">
              <BellRing className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF] shrink-0" />
              <p className="text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                {toastMsg}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setToastMsg('')}
              className="text-xs font-semibold text-[#0066CC] dark:text-[#0A84FF] shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <main className={mainScrollClass}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${family.id}-${activeTab}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.22 }}
            className={activeTab === 'chat' ? 'h-full' : undefined}
          >
            {activeTab === 'home' && (
              <HomeBentoView
                familyId={family.id}
                circleType={family.circleType}
                circlesCount={Math.max(circles.length, 1)}
                currentMember={currentMember}
                members={members}
                events={events}
                meals={meals}
                groceries={groceries}
                tasks={tasks}
                cards={cards}
                onNavigate={setActiveTab}
                onOpenCreateCircle={(mode) => setCreateCircleModal({ open: true, mode })}
                onNudgeToast={(msg) => setToastMsg(msg)}
              />
            )}

            {activeTab === 'schedule' && (
              <ScheduleView
                familyId={family.id}
                circleType={family.circleType}
                currentMember={currentMember}
                members={members}
                events={events}
                meals={meals}
              />
            )}

            {activeTab === 'lists' && (
              <ListsView
                familyId={family.id}
                circleType={family.circleType}
                currentMember={currentMember}
                members={members}
                groceries={groceries}
                tasks={tasks}
                onNudgeToast={(msg) => setToastMsg(msg)}
              />
            )}

            {activeTab === 'chat' && (
              <ChatView
                familyId={family.id}
                familyName={family.name}
                circleType={family.circleType}
                currentMember={currentMember}
                messages={messages}
              />
            )}

            {activeTab === 'finance' && (
              <FinanceView
                familyId={family.id}
                circleType={family.circleType}
                currentMember={currentMember}
                cards={cards}
                expenses={expenses}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        openListsCount={openGroceriesCount + openTasksCount}
        unreadChatCount={unreadChatCount}
        circleType={family.circleType}
      />

      <AppDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        family={family}
        circles={circles}
        currentMember={currentMember}
        theme={theme}
        onToggleTheme={toggleTheme}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onSelectCircle={(cid) => void handleSelectCircle(cid)}
        onOpenCreateCircle={(mode) => setCreateCircleModal({ open: true, mode })}
        onOpenWalkthrough={() => setWalkthroughOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenSettings={() => setFamilySheetOpen(true)}
        onNewAction={() => setActiveTab(activeTab === 'home' ? 'lists' : 'home')}
        onSignOut={() => void handleSignOut()}
        recentEvents={events}
        recentTasks={tasks}
        recentGroceries={groceries}
      />

      <SearchSheet
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        events={events}
        groceries={groceries}
        tasks={tasks}
        cards={cards}
        messages={messages}
        onNavigate={setActiveTab}
        circleType={family.circleType}
      />

      <FamilySheet
        open={familySheetOpen}
        onClose={() => setFamilySheetOpen(false)}
        family={family}
        circles={circles}
        members={members}
        currentMember={currentMember}
        currentUserId={activeUserId}
        userEmail={user.email || ''}
        theme={theme}
        onSetTheme={setTheme}
        onOpenWalkthrough={() => setWalkthroughOpen(true)}
        onSignOut={() => void handleSignOut()}
        onLeftFamily={() => setActiveTab('home')}
      />

      <CreateCircleModal
        open={createCircleModal.open}
        initialMode={createCircleModal.mode}
        user={user}
        defaultDisplayName={currentMember?.displayName || userProfile?.displayName || ''}
        onClose={() => setCreateCircleModal((prev) => ({ ...prev, open: false }))}
        onCircleCreated={(_, circleName) => {
          setSeenMsgCount(0);
          setActiveTab('home');
          setToastMsg(`Switched to ${circleName}`);
        }}
      />

      <WalkthroughModal
        open={walkthroughOpen}
        onFinish={handleFinishWalkthrough}
        onCreateCircle={() => setCreateCircleModal({ open: true, mode: 'create' })}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AppShell />
      </MotionConfig>
    </ErrorBoundary>
  );
}
