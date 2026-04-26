/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, useRef } from 'react';
import WebApp from '@twa-dev/sdk';
import { doc, getDoc, setDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { db, auth } from './lib/firebase';
import { UserStats, GAME_ITEMS, GameItem } from './types';
import { 
  Users, 
  Shield, 
  Zap, 
  Truck, 
  Sword, 
  Eye, 
  Wind, 
  User as UserIcon, 
  UserCheck, 
  ShieldCheck, 
  Coins,
  TrendingUp,
  ChevronRight,
  Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const INITIAL_STATS: Omit<UserStats, 'telegramId' | 'username'> = {
  money: 500,
  manpower: 100,
  ranks: {
    recruits: 0,
    sergeants: 0,
    officers: 0,
  },
  equipment: {
    rifles: 0,
    trucks: 0,
    drones_fpv: 0,
    drones_recon: 0,
    apcs: 0,
    tanks: 0,
    helicopters: 0,
  },
  lastUpdate: Date.now(),
  totalIncome: 0,
};

export default function App() {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'troops' | 'equipment' | 'overview'>('overview');
  const [incomePerSecond, setIncomePerSecond] = useState(0);

  const statsRef = useRef<UserStats | null>(null);

  useEffect(() => {
    WebApp.ready();
    WebApp.expand();
    WebApp.backgroundColor = '#020617';
    WebApp.headerColor = '#0f172a';

    const userData = WebApp.initDataUnsafe.user;
    const telegramId = userData?.id.toString() || 'test_user_' + Math.random().toString(36).substring(7);
    const username = userData?.username || userData?.first_name || 'Commander';

    const initData = async () => {
      try {
        // Try sign in, but handle the restricted-operation error gracefully
        try {
          await signInAnonymously(auth);
        } catch (authError: any) {
          console.warn("Auth initialization restricted, using profile identification:", authError.message);
        }

        const userDocRef = doc(db, 'users', telegramId);
        const userDoc = await getDoc(userDocRef);

        if (!userDoc.exists()) {
          const newStats: UserStats = {
            ...INITIAL_STATS,
            telegramId,
            username,
          };
          await setDoc(userDocRef, newStats);
          setStats(newStats);
          statsRef.current = newStats;
        } else {
          const data = userDoc.data() as UserStats;
          setStats(data);
          statsRef.current = data;
        }

        onSnapshot(userDocRef, (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data() as UserStats;
            setStats(data);
            statsRef.current = data;
          }
        });

      } catch (error) {
        console.error("Initialization error:", error);
      } finally {
        setLoading(false);
      }
    };

    initData();
  }, []);

  // Calculate income per second
  useEffect(() => {
    if (!stats) return;

    let total = 0;
    GAME_ITEMS.forEach(item => {
      let count = 0;
      if (item.type === 'rank') {
        count = stats.ranks[item.id as keyof typeof stats.ranks] || 0;
      } else {
        count = stats.equipment[item.id as keyof typeof stats.equipment] || 0;
      }
      total += count * item.income;
    });

    setIncomePerSecond(total);
  }, [stats]);

  // Idle income timer
  useEffect(() => {
    const interval = setInterval(() => {
      if (statsRef.current && incomePerSecond > 0) {
        const userDocRef = doc(db, 'users', statsRef.current.telegramId);
        const moneyEarned = incomePerSecond;
        
        updateDoc(userDocRef, {
          money: statsRef.current.money + moneyEarned,
          totalIncome: (statsRef.current.totalIncome || 0) + moneyEarned,
          lastUpdate: Date.now()
        }).catch(err => console.error("Money update failed", err));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [incomePerSecond]);

  const buyItem = async (item: GameItem) => {
    if (!stats) return;
    if (stats.money < item.cost) {
      WebApp.HapticFeedback.notificationOccurred('error');
      return;
    }

    const userDocRef = doc(db, 'users', stats.telegramId);
    const updates: any = {
      money: stats.money - item.cost,
    };

    if (item.type === 'rank') {
      updates[`ranks.${item.id}`] = (stats.ranks[item.id as keyof typeof stats.ranks] || 0) + 1;
    } else {
      updates[`equipment.${item.id}`] = (stats.equipment[item.id as keyof typeof stats.equipment] || 0) + 1;
    }

    try {
      await updateDoc(userDocRef, updates);
      WebApp.HapticFeedback.impactOccurred('medium');
    } catch (error) {
      console.error("Buy failed:", error);
    }
  };

  const IconComponent = ({ name, className }: { name: string, className?: string }) => {
    const icons: Record<string, any> = {
      User: UserIcon,
      UserCheck,
      ShieldCheck,
      Sword,
      Truck,
      Zap,
      Eye,
      ShieldPath: Shield,
      ShieldAlert: Shield,
      Wind
    };
    const Component = icons[name] || UserIcon;
    return <Component className={className} />;
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-slate-200">
        <div className="flex flex-col items-center">
          <div className="w-10 h-10 bg-lime-500 rounded flex items-center justify-center font-bold text-slate-950 animate-pulse mb-4">MC</div>
          <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-slate-500">Initializing Command...</p>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans p-4 md:p-6 pb-24 selection:bg-lime-500/30">
      {/* Tactical Header */}
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-lime-500 rounded flex items-center justify-center font-bold text-slate-950 text-lg">MC</div>
          <div>
            <h1 className="text-xl font-black tracking-tight flex items-center uppercase text-white">
              MILITARY COMMAND <span className="text-slate-500 text-[10px] font-normal ml-2 tracking-widest">v4.2.0</span>
            </h1>
            <div className="text-[9px] text-slate-500 font-black tracking-[0.2em] uppercase flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-lime-500 animate-pulse"></span>
              Operative: {stats.username}
            </div>
          </div>
        </div>
        
        <div className="flex gap-6 w-full sm:w-auto">
          <div className="flex-1 text-left sm:text-right">
            <div className="text-[9px] text-slate-500 uppercase font-black tracking-widest mb-1">State Budget</div>
            <div className="text-lime-500 font-mono font-bold text-xl tabular-nums">
              ${Math.floor(stats.money).toLocaleString()}
            </div>
          </div>
          <div className="flex-1 text-left sm:text-right">
            <div className="text-[9px] text-slate-500 uppercase font-black tracking-widest mb-1">Net Revenue</div>
            <div className="text-blue-400 font-mono font-bold text-xl tabular-nums">
              +${incomePerSecond.toLocaleString()}<span className="text-[10px] ml-1">/sec</span>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 sticky top-2 z-30">
        {['overview', 'troops', 'equipment'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={`flex-1 py-3 px-4 text-[9px] font-black uppercase tracking-[0.2em] rounded-xl border transition-all ${
              activeTab === tab 
              ? 'bg-lime-500 border-lime-400 text-slate-950 shadow-[0_0_15px_rgba(132,204,22,0.3)]' 
              : 'bg-slate-900/50 border-slate-800 text-slate-500 hover:text-slate-300 hover:border-slate-700'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <main>
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              {/* Personnel Card - Large */}
              <div className="bento-card col-span-1 sm:col-span-2 row-span-2 border-l-4 border-l-lime-500 min-h-[320px]">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <div className="stat-label mb-1">Army Personnel</div>
                    <div className="stat-value">
                      {Object.values(stats.ranks).reduce((a: number, b) => a + (b as number), 0).toLocaleString()} 
                      <span className="text-[10px] font-semibold text-slate-500 ml-2 uppercase tracking-widest">Units Active</span>
                    </div>
                  </div>
                  <div className="px-2 py-1 bg-lime-500/10 text-lime-500 border border-lime-500/20 rounded text-[8px] font-black tracking-[0.2em]">READY</div>
                </div>
                
                <div className="space-y-5">
                  {GAME_ITEMS.filter(i => i.type === 'rank').map(rank => {
                    const count = stats.ranks[rank.id as keyof typeof stats.ranks] || 0;
                    return (
                      <div key={rank.id}>
                        <div className="flex justify-between text-[9px] font-black uppercase tracking-wider mb-2">
                          <span className="text-slate-500">{rank.name}s</span>
                          <span className="text-slate-200">{count.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden">
                          <div 
                            className="bg-lime-500 h-full transition-all duration-700" 
                            style={{ width: `${Math.min(100, (count / 100) * 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button 
                  onClick={() => setActiveTab('troops')}
                  className="w-full mt-10 py-3 bg-slate-800/50 hover:bg-slate-800 rounded-xl text-[9px] font-black tracking-[0.2em] transition-all uppercase border border-slate-700/50 hover:border-lime-500/50 hover:text-lime-500"
                >
                  Recruit Personnel
                </button>
              </div>

              {/* Economic Engine Card */}
              <div className="bento-card col-span-1 sm:col-span-2 bg-gradient-to-br from-slate-900/80 to-slate-800/50">
                <div>
                  <div className="stat-label mb-1">Economic Engine</div>
                  <div className="stat-value text-blue-400">
                    ${Math.floor(stats.totalIncome || 0).toLocaleString()}
                    <span className="text-[10px] text-slate-500 ml-2 font-black uppercase tracking-widest">Assets</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-6">
                  <div className="p-3 border border-slate-700/30 rounded-xl bg-slate-950/50">
                    <div className="text-[8px] text-slate-500 uppercase font-black mb-1 tracking-widest">Force Scale</div>
                    <div className="text-xs font-bold text-slate-200">Tier A</div>
                  </div>
                  <div className="p-3 border border-slate-700/30 rounded-xl bg-slate-950/50">
                    <div className="text-[8px] text-slate-500 uppercase font-black mb-1 tracking-widest">Supply Flux</div>
                    <div className="text-xs font-bold text-lime-500">STABLE</div>
                  </div>
                </div>
              </div>

              {/* Drone Wing Card */}
              <div className="bento-card col-span-1">
                <div>
                  <div className="stat-label mb-1">Drone Wing</div>
                  <div className="stat-value">{(stats.equipment.drones_fpv + stats.equipment.drones_recon).toLocaleString()}</div>
                </div>
                <div className="flex flex-col gap-2 mt-4">
                  <div className="flex justify-between items-center bg-slate-950/50 p-2.5 rounded-lg border border-slate-800/50">
                    <span className="text-[8px] text-slate-500 uppercase font-black tracking-widest">FPV Units</span>
                    <span className="text-amber-500 font-mono text-[10px] font-bold">{stats.equipment.drones_fpv}</span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-950/50 p-2.5 rounded-lg border border-slate-800/50">
                    <span className="text-[8px] text-slate-500 uppercase font-black tracking-widest">Recon Hub</span>
                    <span className="text-blue-400 font-mono text-[10px] font-bold">{stats.equipment.drones_recon}</span>
                  </div>
                </div>
              </div>

              {/* Heavy Equipment Card */}
              <div className="bento-card col-span-1 border-l-4 border-l-blue-500">
                <div>
                  <div className="stat-label mb-1">Heavy Armor</div>
                  <div className="stat-value text-slate-100">{stats.equipment.tanks + stats.equipment.apcs}</div>
                </div>
                <p className="text-[9px] text-slate-500 mt-3 leading-relaxed font-bold uppercase tracking-widest">
                  Operational tank fleets and transport units.
                </p>
                <div className="mt-6 flex items-center justify-between text-[8px] font-black text-slate-600 uppercase tracking-[0.2em]">
                  <span>System Sync</span>
                  <span className="text-blue-500">98%</span>
                </div>
              </div>
            </motion.div>
          )}

          {(activeTab === 'troops' || activeTab === 'equipment') && (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {GAME_ITEMS.filter(item => item.type === (activeTab === 'troops' ? 'rank' : 'equipment')).map((item) => {
                const count = item.type === 'rank' 
                  ? stats.ranks[item.id as keyof typeof stats.ranks] || 0
                  : stats.equipment[item.id as keyof typeof stats.equipment] || 0;
                const canAfford = stats.money >= item.cost;
                
                return (
                  <div 
                    key={item.id}
                    onClick={() => buyItem(item)}
                    className={`bento-card group active:scale-[0.98] cursor-pointer ${
                      !canAfford && 'opacity-60 grayscale-[0.5]'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div className={`p-3.5 rounded-xl transition-colors ${canAfford ? 'bg-lime-500/10 text-lime-500' : 'bg-slate-900 text-slate-600'}`}>
                        <IconComponent name={item.icon} className="w-6 h-6" />
                      </div>
                      <div className="text-right">
                        <div className="text-[8px] font-black text-slate-600 uppercase tracking-[0.2em] mb-1">Stock</div>
                        <div className="text-lg font-mono font-bold text-slate-300 tabular-nums">x{count}</div>
                      </div>
                    </div>
                    
                    <div className="mb-6">
                      <h4 className="text-xs font-black text-white uppercase tracking-[0.15em] mb-1.5">{item.name}</h4>
                      <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="border-t border-slate-800/50 pt-4 flex flex-col gap-3">
                      <div className="flex justify-between items-center text-[9px] font-black uppercase tracking-widest">
                        <span className="text-slate-600">Output</span>
                        <span className="text-lime-500 font-mono">+${item.income}/sec</span>
                      </div>
                      <button className={`w-full py-3 rounded-xl text-[9px] font-black tracking-[0.2em] transition-all uppercase border ${
                        canAfford 
                        ? 'bg-lime-500/10 border-lime-500/30 text-lime-500 group-hover:bg-lime-500 group-hover:text-slate-950 group-hover:border-lime-500' 
                        : 'bg-slate-900 border-slate-800 text-slate-600'
                      }`}>
                        Allocate: ${item.cost.toLocaleString()}
                      </button>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Decorative Grid Overlay */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] overflow-hidden z-[1] select-none">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(132,204,22,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(132,204,22,0.1)_1px,transparent_1px)] bg-[size:40px_40px]"></div>
      </div>
    </div>
  );
}
