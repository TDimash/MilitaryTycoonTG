export interface UserStats {
  telegramId: string;
  username: string;
  money: number;
  manpower: number;
  ranks: {
    recruits: number;
    sergeants: number;
    officers: number;
  };
  equipment: {
    rifles: number;
    trucks: number;
    drones_fpv: number;
    drones_recon: number;
    apcs: number;
    tanks: number;
    helicopters: number;
  };
  lastUpdate: number;
  totalIncome: number;
}

export interface GameItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  income: number;
  manpowerCost: number;
  type: 'rank' | 'equipment';
  icon: string;
}

export const GAME_ITEMS: GameItem[] = [
  // Ranks
  { id: 'recruits', name: 'Recruit', description: 'Basic infantry soldier', cost: 100, income: 1, manpowerCost: 1, type: 'rank', icon: 'User' },
  { id: 'sergeants', name: 'Sergeant', description: 'Experienced squad leader', cost: 500, income: 6, manpowerCost: 1, type: 'rank', icon: 'UserCheck' },
  { id: 'officers', name: 'Officer', description: 'Strategic field commander', cost: 2500, income: 35, manpowerCost: 1, type: 'rank', icon: 'ShieldCheck' },
  
  // Equipment
  { id: 'rifles', name: 'Assault Rifles', description: 'Modern weaponry for your troops', cost: 300, income: 3, manpowerCost: 0, type: 'equipment', icon: 'Sword' },
  { id: 'trucks', name: 'Supply Trucks', description: 'Logistics and transport', cost: 1200, income: 15, manpowerCost: 0, type: 'equipment', icon: 'Truck' },
  { id: 'drones_fpv', name: 'FPV Drones', description: 'Precision strike capability', cost: 2000, income: 30, manpowerCost: 0, type: 'equipment', icon: 'Zap' },
  { id: 'drones_recon', name: 'Recon Drones', description: 'Advanced surveillance systems', cost: 8000, income: 120, manpowerCost: 0, type: 'equipment', icon: 'Eye' },
  { id: 'apcs', name: 'APCs', description: 'Armored personnel carriers', cost: 15000, income: 250, manpowerCost: 0, type: 'equipment', icon: 'ShieldPath' },
  { id: 'tanks', name: 'Main Battle Tanks', description: 'Heavy armored breakthrough units', cost: 50000, income: 900, manpowerCost: 0, type: 'equipment', icon: 'ShieldAlert' },
  { id: 'helicopters', name: 'Attack Helicopters', description: 'Air superiority and support', cost: 250000, income: 5000, manpowerCost: 0, type: 'equipment', icon: 'Wind' },
];
