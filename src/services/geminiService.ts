import { GoogleGenAI, Type } from "@google/genai";
import { Country, SimulationEvent, GlobalState, BattleResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 5): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const errorMessage = error?.message || (typeof error === 'string' ? error : '');
      const isQuotaError = errorMessage.includes('429') || 
                          errorMessage.toLowerCase().includes('quota') ||
                          error?.status === 'RESOURCE_EXHAUSTED';
      
      if (isQuotaError) {
        if (i === maxRetries - 1) {
          // On last retry, throw a specific error message that the UI can parse
          throw new Error('RATE_LIMIT_EXCEEDED');
        }
        const waitTime = Math.pow(2, i + 2) * 1000 + Math.random() * 1000;
        console.warn(`Quota exceeded. Retrying in ${Math.round(waitTime)}ms... (Attempt ${i + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

const STATIC_FALLBACK_DATA = {
  countries: [
    { id: "USA", name: "United States", militaryPower: 98, economicStrength: 95, stability: 85, alliances: ["GBR", "FRA", "DEU", "JPN", "KOR", "CAN", "AUS", "UKR", "ISR"], isAtWar: false, conflictIntensity: 0, enemies: ["RUS", "CHN", "IRN", "PRK"], nuclearCapable: true, resources: { oil: 80, tech: 95, food: 90 } },
    { id: "RUS", name: "Russia", militaryPower: 85, economicStrength: 45, stability: 60, alliances: ["CHN", "BLR", "IRN", "PRK", "SYR"], isAtWar: true, conflictIntensity: 85, enemies: ["USA", "UKR", "GBR", "FRA", "DEU"], nuclearCapable: true, resources: { oil: 95, tech: 50, food: 70 } },
    { id: "CHN", name: "China", militaryPower: 92, economicStrength: 90, stability: 80, alliances: ["RUS", "PRK", "IRN", "PAK"], isAtWar: false, conflictIntensity: 10, enemies: ["USA", "JPN", "KOR", "IND", "TWN"], nuclearCapable: true, resources: { oil: 40, tech: 85, food: 60 } },
    { id: "UKR", name: "Ukraine", militaryPower: 65, economicStrength: 30, stability: 40, alliances: ["USA", "GBR", "FRA", "DEU", "POL"], isAtWar: true, conflictIntensity: 95, enemies: ["RUS", "BLR"], nuclearCapable: false, resources: { oil: 10, tech: 40, food: 85 } },
    { id: "ISR", name: "Israel", militaryPower: 82, economicStrength: 75, stability: 65, alliances: ["USA", "GBR", "DEU"], isAtWar: true, conflictIntensity: 75, enemies: ["IRN", "SYR", "LBN"], nuclearCapable: true, resources: { oil: 20, tech: 90, food: 50 } },
    { id: "IRN", name: "Iran", militaryPower: 60, economicStrength: 40, stability: 55, alliances: ["RUS", "CHN", "SYR"], isAtWar: false, conflictIntensity: 30, enemies: ["USA", "ISR", "SAU"], nuclearCapable: false, resources: { oil: 90, tech: 45, food: 50 } },
    { id: "IND", name: "India", militaryPower: 80, economicStrength: 70, stability: 75, alliances: ["USA", "FRA", "RUS"], isAtWar: false, conflictIntensity: 15, enemies: ["PAK", "CHN"], nuclearCapable: true, resources: { oil: 30, tech: 70, food: 80 } },
    { id: "PAK", name: "Pakistan", militaryPower: 65, economicStrength: 35, stability: 50, alliances: ["CHN", "SAU", "TUR"], isAtWar: false, conflictIntensity: 20, enemies: ["IND", "AFG"], nuclearCapable: true, resources: { oil: 15, tech: 40, food: 60 } },
    { id: "JPN", name: "Japan", militaryPower: 75, economicStrength: 85, stability: 90, alliances: ["USA", "KOR", "AUS", "GBR"], isAtWar: false, conflictIntensity: 5, enemies: ["CHN", "RUS", "PRK"], nuclearCapable: false, resources: { oil: 5, tech: 95, food: 40 } },
    { id: "KOR", name: "South Korea", militaryPower: 78, economicStrength: 80, stability: 85, alliances: ["USA", "JPN", "AUS"], isAtWar: false, conflictIntensity: 15, enemies: ["PRK", "CHN"], nuclearCapable: false, resources: { oil: 5, tech: 90, food: 45 } },
    { id: "PRK", name: "North Korea", militaryPower: 70, economicStrength: 10, stability: 70, alliances: ["CHN", "RUS", "IRN"], isAtWar: false, conflictIntensity: 25, enemies: ["USA", "KOR", "JPN"], nuclearCapable: true, resources: { oil: 10, tech: 30, food: 20 } },
    { id: "GBR", name: "United Kingdom", militaryPower: 80, economicStrength: 80, stability: 85, alliances: ["USA", "FRA", "DEU", "CAN", "AUS", "UKR"], isAtWar: false, conflictIntensity: 5, enemies: ["RUS", "IRN"], nuclearCapable: true, resources: { oil: 40, tech: 85, food: 60 } },
    { id: "FRA", name: "France", militaryPower: 82, economicStrength: 82, stability: 85, alliances: ["USA", "GBR", "DEU", "CAN", "AUS", "UKR"], isAtWar: false, conflictIntensity: 5, enemies: ["RUS", "IRN"], nuclearCapable: true, resources: { oil: 10, tech: 85, food: 70 } },
    { id: "DEU", name: "Germany", militaryPower: 70, economicStrength: 90, stability: 88, alliances: ["USA", "GBR", "FRA", "POL", "UKR"], isAtWar: false, conflictIntensity: 5, enemies: ["RUS", "IRN"], nuclearCapable: false, resources: { oil: 10, tech: 90, food: 60 } },
    { id: "POL", name: "Poland", militaryPower: 65, economicStrength: 60, stability: 80, alliances: ["USA", "DEU", "FRA", "UKR"], isAtWar: false, conflictIntensity: 10, enemies: ["RUS", "BLR"], nuclearCapable: false, resources: { oil: 15, tech: 60, food: 75 } },
    { id: "SAU", name: "Saudi Arabia", militaryPower: 60, economicStrength: 85, stability: 75, alliances: ["USA", "PAK", "EGY"], isAtWar: false, conflictIntensity: 10, enemies: ["IRN", "SYR"], nuclearCapable: false, resources: { oil: 100, tech: 50, food: 30 } },
    { id: "TUR", name: "Turkey", militaryPower: 75, economicStrength: 65, stability: 70, alliances: ["USA", "PAK", "AZE"], isAtWar: false, conflictIntensity: 20, enemies: ["SYR", "ARM"], nuclearCapable: false, resources: { oil: 10, tech: 65, food: 80 } },
    { id: "AUS", name: "Australia", militaryPower: 65, economicStrength: 75, stability: 92, alliances: ["USA", "GBR", "JPN", "KOR", "CAN"], isAtWar: false, conflictIntensity: 0, enemies: ["CHN"], nuclearCapable: false, resources: { oil: 50, tech: 75, food: 95 } },
    { id: "CAN", name: "Canada", militaryPower: 60, economicStrength: 80, stability: 90, alliances: ["USA", "GBR", "FRA", "DEU", "AUS"], isAtWar: false, conflictIntensity: 0, enemies: ["RUS"], nuclearCapable: false, resources: { oil: 85, tech: 80, food: 95 } },
    { id: "BRA", name: "Brazil", militaryPower: 55, economicStrength: 70, stability: 70, alliances: ["USA", "CHN", "ARG"], isAtWar: false, conflictIntensity: 0, enemies: [], nuclearCapable: false, resources: { oil: 70, tech: 50, food: 100 } }
  ],
  globalState: {
    defcon: 3,
    globalStability: 65,
    activeConflicts: 3,
    turn: 1
  },
  initialEvents: [
    { id: "e1", timestamp: Date.now(), type: "military", title: "Ukraine-Russia Front Stabilizes", description: "Heavy fighting continues in Eastern Ukraine as both sides dig in for a prolonged winter campaign.", impactedCountries: ["UKR", "RUS"], severity: "high" },
    { id: "e2", timestamp: Date.now(), type: "diplomatic", title: "Middle East Tensions Escalate", description: "Regional powers exchange threats following a series of maritime incidents in the Persian Gulf.", impactedCountries: ["IRN", "ISR", "SAU", "USA"], severity: "medium" },
    { id: "e3", timestamp: Date.now(), type: "economic", title: "Global Tech Supply Chain Strain", description: "New export restrictions on semiconductor technology lead to market volatility in the tech sector.", impactedCountries: ["USA", "CHN", "JPN", "KOR"], severity: "medium" }
  ]
};

export async function initializeWorldState(): Promise<{ countries: Country[], globalState: GlobalState, initialEvents: SimulationEvent[], isOffline?: boolean }> {
  try {
    return await withRetry(async () => {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: "Search for current active global conflicts and wars as of March 2026. Initialize a realistic geopolitical simulation state based on this real-world data. Provide a list of major world countries (at least 20) with their military power, economic strength, stability, and current alliances. Reflect real-world tensions (e.g., Ukraine, Middle East, Taiwan Strait, etc.). Ensure India and Pakistan are included in the list to reflect their ongoing tensions. For countries at war, provide a conflictIntensity (0-100) based on the scale of fighting. Also provide a starting global state (DEFCON, stability) and a set of 3-5 initial intelligence events summarizing the current state of the world.",
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              countries: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING, description: "ISO 3-letter code" },
                    name: { type: Type.STRING },
                    militaryPower: { type: Type.NUMBER },
                    economicStrength: { type: Type.NUMBER },
                    stability: { type: Type.NUMBER },
                    alliances: { type: Type.ARRAY, items: { type: Type.STRING } },
                    isAtWar: { type: Type.BOOLEAN },
                    conflictIntensity: { type: Type.NUMBER, description: "0-100, intensity of active conflict" },
                    enemies: { type: Type.ARRAY, items: { type: Type.STRING } },
                    nuclearCapable: { type: Type.BOOLEAN },
                    resources: {
                      type: Type.OBJECT,
                      properties: {
                        oil: { type: Type.NUMBER },
                        tech: { type: Type.NUMBER },
                        food: { type: Type.NUMBER }
                      }
                    }
                  },
                  required: ["id", "name", "militaryPower", "economicStrength", "stability", "alliances", "isAtWar", "enemies", "nuclearCapable", "resources"]
                }
              },
              globalState: {
                type: Type.OBJECT,
                properties: {
                  defcon: { type: Type.NUMBER },
                  globalStability: { type: Type.NUMBER },
                  activeConflicts: { type: Type.NUMBER },
                  turn: { type: Type.NUMBER }
                },
                required: ["defcon", "globalStability", "activeConflicts", "turn"]
              },
              initialEvents: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    timestamp: { type: Type.NUMBER },
                    type: { type: Type.STRING, enum: ["diplomatic", "military", "economic", "cyber"] },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    impactedCountries: { type: Type.ARRAY, items: { type: Type.STRING } },
                    severity: { type: Type.STRING, enum: ["low", "medium", "high", "critical"] }
                  },
                  required: ["id", "timestamp", "type", "title", "description", "impactedCountries", "severity"]
                }
              }
            },
            required: ["countries", "globalState", "initialEvents"]
          }
        }
      });

      const text = response.text;
      if (!text) {
        throw new Error("AI model returned an empty response. This may be due to safety filters or a temporary glitch.");
      }

      try {
        const cleanedText = text.replace(/```json\n?|```/g, "").trim();
        const result = JSON.parse(cleanedText);
        if (!result || typeof result !== 'object') {
          throw new Error("Invalid response format");
        }
        return result;
      } catch (e) {
        console.error("Failed to parse AI response as JSON:", text);
        throw new Error("The intelligence core returned a malformed report. Please try again.");
      }
    });
  } catch (err: any) {
    if (err.message === 'RATE_LIMIT_EXCEEDED' || err.message.toLowerCase().includes('quota')) {
      console.warn("Persistent quota exhaustion detected. Falling back to static emergency data.");
      return { 
        countries: STATIC_FALLBACK_DATA.countries,
        globalState: STATIC_FALLBACK_DATA.globalState,
        initialEvents: STATIC_FALLBACK_DATA.initialEvents as SimulationEvent[],
        isOffline: true 
      };
    }
    throw err;
  }
}

export async function simulateTurn(
  countries: Country[], 
  globalState: GlobalState, 
  userAction?: string
): Promise<{ 
  updatedCountries: Country[], 
  updatedGlobalState: GlobalState, 
  events: SimulationEvent[],
  isOffline?: boolean 
}> {
  try {
    return await withRetry(async () => {
      const prompt = `
        Current Year: 2026
        Turn: ${globalState.turn}
        DEFCON: ${globalState.defcon}
        Global Stability: ${globalState.globalStability}%
        
        User Action: ${userAction || "None - proceed with natural geopolitical progression"}
        
        Simulate the next turn of this global conflict. Consider current alliances, economic tensions, and military movements. 
        Search for recent news (as of March 2026) regarding global conflicts to inform the simulation.
        
        IMPORTANT: Alliances are dynamic. AI-controlled countries should form or dissolve alliances based on shared interests, threats, or events.
        If the User Action is a DIPLOMATIC ACTION (propose/break alliance), evaluate the target country's response based on their current state, enemies, and stability.
        
        Generate realistic events (diplomatic, military, economic, or cyber). 
        Update country stats, ALLIANCES, and conflictIntensity (0-100) based on these events.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: [
          { text: prompt },
          { text: `Current Countries State: ${JSON.stringify(countries)}` }
        ],
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              updatedCountries: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    militaryPower: { type: Type.NUMBER },
                    economicStrength: { type: Type.NUMBER },
                    stability: { type: Type.NUMBER },
                    isAtWar: { type: Type.BOOLEAN },
                    conflictIntensity: { type: Type.NUMBER, description: "0-100, intensity of active conflict" },
                    enemies: { type: Type.ARRAY, items: { type: Type.STRING } },
                    alliances: { type: Type.ARRAY, items: { type: Type.STRING } }
                  }
                }
              },
              updatedGlobalState: {
                type: Type.OBJECT,
                properties: {
                  defcon: { type: Type.NUMBER },
                  globalStability: { type: Type.NUMBER },
                  activeConflicts: { type: Type.NUMBER },
                  turn: { type: Type.NUMBER }
                }
              },
              events: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    type: { type: Type.STRING, enum: ["diplomatic", "military", "economic", "cyber"] },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    impactedCountries: { type: Type.ARRAY, items: { type: Type.STRING } },
                    severity: { type: Type.STRING, enum: ["low", "medium", "high", "critical"] }
                  }
                }
              }
            },
            required: ["updatedCountries", "updatedGlobalState", "events"]
          }
        }
      });

      const text = response.text;
      if (!text) {
        throw new Error("AI model returned an empty response. This may be due to safety filters or a temporary glitch.");
      }

      let result;
      try {
        const cleanedText = text.replace(/```json\n?|```/g, "").trim();
        result = JSON.parse(cleanedText);
        if (!result || typeof result !== 'object') {
          throw new Error("Invalid response format");
        }
      } catch (e) {
        console.error("Failed to parse simulation turn response:", text);
        throw new Error("The simulation engine returned a malformed state. Please try again.");
      }
      
      const updatedCountriesRaw = result.updatedCountries || [];
      const updatedGlobalStateRaw = result.updatedGlobalState || {};
      const eventsRaw = result.events || [];

      // Merge updates back into full country objects
      const updatedCountries = countries.map(c => {
        const update = updatedCountriesRaw.find((u: any) => u.id === c.id);
        return update ? { ...c, ...update } : c;
      });

      return {
        updatedCountries,
        updatedGlobalState: { ...globalState, ...updatedGlobalStateRaw, turn: globalState.turn + 1 },
        events: eventsRaw.map((e: any) => ({ ...e, timestamp: Date.now() }))
      };
    });
  } catch (err: any) {
    if (err.message === 'RATE_LIMIT_EXCEEDED' || err.message.toLowerCase().includes('quota')) {
      console.warn("Persistent quota exhaustion detected during turn. Using simplified local logic.");
      // Simplified local logic for turn progression
      const updatedCountries = countries.map(c => ({
        ...c,
        stability: Math.max(0, Math.min(100, c.stability + (Math.random() - 0.5) * 5)),
        economicStrength: Math.max(0, Math.min(100, c.economicStrength + (Math.random() - 0.5) * 2))
      }));
      return {
        updatedCountries,
        updatedGlobalState: { ...globalState, turn: globalState.turn + 1 },
        isOffline: true,
        events: [{
          id: `fallback-${Date.now()}`,
          timestamp: Date.now(),
          type: "diplomatic",
          title: "Intelligence Uplink Interrupted",
          description: "Global intelligence feeds are currently offline. Simulation is proceeding with local predictive models.",
          impactedCountries: [],
          severity: "low"
        }] as SimulationEvent[]
      };
    }
    throw err;
  }
}

export async function simulateBattle(
  countryA: Country,
  countryB: Country,
  allCountries: Country[],
  globalState: GlobalState,
  supportersA: string[] = [],
  supportersB: string[] = [],
  strategicVariable?: string
): Promise<BattleResult & { isOffline?: boolean }> {
  try {
    return await withRetry(async () => {
      const getCountryName = (id: string) => allCountries.find(c => c.id === id)?.name || id;
      
      const prompt = `
        BATTLE SIMULATION: ${countryA.name} vs ${countryB.name}
        
        Current Global Context:
        DEFCON: ${globalState.defcon}
        Global Stability: ${globalState.globalStability}%
        
        Combatant A: ${countryA.name}
        - Military: ${countryA.militaryPower}/100
        - Economy: ${countryA.economicStrength}/100
        - Stability: ${countryA.stability}/100
        - Alliances: ${countryA.alliances.join(', ')}
        - ACTIVE SUPPORTERS: ${supportersA.map(getCountryName).join(', ') || 'None'}
        
        Combatant B: ${countryB.name}
        - Military: ${countryB.militaryPower}/100
        - Economy: ${countryB.economicStrength}/100
        - Stability: ${countryB.stability}/100
        - Alliances: ${countryB.alliances.join(', ')}
        - ACTIVE SUPPORTERS: ${supportersB.map(getCountryName).join(', ') || 'None'}
        
        ${strategicVariable ? `CRITICAL STRATEGIC VARIABLE: "${strategicVariable}"` : ''}
        
        Simulate a realistic military conflict between these two nations. 
        ${strategicVariable ? `IMPORTANT: Factor in the impact of the strategic variable: "${strategicVariable}". How does this event change the course of the war?` : ''}
        CRITICAL: Evaluate the PROS and CONS of the active supporters' interventions. 
        How does ${supportersA.map(getCountryName).join(', ')}'s support change the balance for ${countryA.name}?
        How does ${supportersB.map(getCountryName).join(', ')}'s support change the balance for ${countryB.name}?
        
        Consider their real-world geopolitical positions, geography, and potential intervention from allies.
        Search for current real-world tensions and military capabilities to inform this specific battle.
        
        Provide a detailed description of the conflict progression and the final outcome.
        Calculate the impact on both nations' military, economy, and stability.
        Calculate the global impact on DEFCON and global stability.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents: [
          { text: prompt },
          { text: `All Countries Context: ${JSON.stringify(allCountries)}` }
        ],
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              winner: { type: Type.STRING, description: "ID of the winner or 'stalemate'" },
              description: { type: Type.STRING, description: "Detailed narrative of the battle" },
              militaryImpact: {
                type: Type.OBJECT,
                additionalProperties: { type: Type.NUMBER },
                description: "Map of country IDs to change in military power"
              },
              economicImpact: {
                type: Type.OBJECT,
                additionalProperties: { type: Type.NUMBER },
                description: "Map of country IDs to change in economic strength"
              },
              stabilityImpact: {
                type: Type.OBJECT,
                additionalProperties: { type: Type.NUMBER },
                description: "Map of country IDs to change in stability"
              },
              globalImpact: {
                type: Type.OBJECT,
                properties: {
                  defconChange: { type: Type.NUMBER },
                  stabilityChange: { type: Type.NUMBER }
                },
                required: ["defconChange", "stabilityChange"]
              },
              events: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    type: { type: Type.STRING, enum: ["diplomatic", "military", "economic", "cyber"] },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    impactedCountries: { type: Type.ARRAY, items: { type: Type.STRING } },
                    severity: { type: Type.STRING, enum: ["low", "medium", "high", "critical"] }
                  },
                  required: ["id", "type", "title", "description", "impactedCountries", "severity"]
                }
              }
            },
            required: ["winner", "description", "militaryImpact", "economicImpact", "stabilityImpact", "globalImpact", "events"]
          }
        }
      });

      const text = response.text;
      if (!text) throw new Error("Empty response from AI");

      const cleanedText = text.replace(/```json\n?|```/g, "").trim();
      const result = JSON.parse(cleanedText);
      
      return {
        ...result,
        events: (result.events || []).map((e: any) => ({
          ...e,
          timestamp: Date.now()
        }))
      };
    });
  } catch (err: any) {
    if (err.message === 'RATE_LIMIT_EXCEEDED' || err.message.toLowerCase().includes('quota')) {
      console.warn("Persistent quota exhaustion detected during battle. Using simplified local logic.");
      // Simplified local logic for battle outcome
      const winner = countryA.militaryPower > countryB.militaryPower ? countryA.id : countryB.id;
      return {
        winner,
        description: "The battle was simulated using local tactical models due to an intelligence uplink failure. The outcome was determined by raw military power and strategic positioning.",
        militaryImpact: { [countryA.id]: -5, [countryB.id]: -5 },
        economicImpact: { [countryA.id]: -2, [countryB.id]: -2 },
        stabilityImpact: { [countryA.id]: -3, [countryB.id]: -3 },
        globalImpact: { defconChange: 0, stabilityChange: -1 },
        isOffline: true,
        events: [{
          id: `battle-fallback-${Date.now()}`,
          timestamp: Date.now(),
          type: "military",
          title: "Tactical Uplink Lost",
          description: "Battle results calculated via local command systems.",
          impactedCountries: [countryA.id, countryB.id],
          severity: "medium"
        }] as SimulationEvent[]
      };
    }
    throw err;
  }
}
