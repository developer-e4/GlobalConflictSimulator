export interface Country {
  id: string;
  name: string;
  militaryPower: number; // 0-100
  economicStrength: number; // 0-100
  stability: number; // 0-100
  alliances: string[];
  isAtWar: boolean;
  conflictIntensity?: number; // 0-100, only relevant if isAtWar is true
  enemies: string[];
  nuclearCapable: boolean;
  resources: {
    oil: number;
    tech: number;
    food: number;
  };
}

export interface SimulationEvent {
  id: string;
  timestamp: number;
  type: 'diplomatic' | 'military' | 'economic' | 'cyber';
  title: string;
  description: string;
  impactedCountries: string[];
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface GlobalState {
  defcon: number; // 5 to 1
  globalStability: number; // 0-100
  activeConflicts: number;
  turn: number;
}

export interface BattleResult {
  winner: string | 'stalemate';
  description: string;
  militaryImpact: { [countryId: string]: number }; // Change in military power
  economicImpact: { [countryId: string]: number }; // Change in economic strength
  stabilityImpact: { [countryId: string]: number }; // Change in stability
  globalImpact: {
    defconChange: number;
    stabilityChange: number;
  };
  events: SimulationEvent[];
  isOffline?: boolean;
}
