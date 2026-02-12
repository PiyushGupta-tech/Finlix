/**
 * Helper script to fetch real F&O tokens from Scrip Master
 * This will be used to populate the config with actual contracts
 */

interface ScripData {
  exch_seg: string;
  instrumenttype: string;
  name: string;
  expiry?: string;
  strike?: number;
  token?: string;
  symbol?: string;
}

interface FOTokenResult {
  futures: ScripData[];
  options: ScripData[];
}

export async function fetchRealFOTokens(): Promise<FOTokenResult> {
  try {
    const response = await fetch('/internal-api/scrip-master');
    const result = await response.json() as { success: boolean; data?: ScripData[] };
    
    if (!result.success || !result.data) {
      throw new Error('Failed to fetch scrip master');
    }
    
    const scrips = result.data;
    
    // Get current month Nifty Futures
    const niftyFutures = scrips
      .filter((s: ScripData) => 
        s.exch_seg === "NFO" && 
        s.instrumenttype === "FUTIDX" && 
        s.name === "NIFTY" &&
        s.expiry
      )
      .sort((a: ScripData, b: ScripData) => 
        new Date(a.expiry!).getTime() - new Date(b.expiry!).getTime()
      )
      .slice(0, 1);
    
    // Get current month Bank Nifty Futures
    const bankNiftyFutures = scrips
      .filter((s: ScripData) => 
        s.exch_seg === "NFO" && 
        s.instrumenttype === "FUTIDX" && 
        s.name === "BANKNIFTY" &&
        s.expiry
      )
      .sort((a: ScripData, b: ScripData) => 
        new Date(a.expiry!).getTime() - new Date(b.expiry!).getTime()
      )
      .slice(0, 1);
    
    // Get Fin Nifty Futures
    const finNiftyFutures = scrips
      .filter((s: ScripData) => 
        s.exch_seg === "NFO" && 
        s.instrumenttype === "FUTIDX" && 
        s.name === "FINNIFTY" &&
        s.expiry
      )
      .sort((a: ScripData, b: ScripData) => 
        new Date(a.expiry!).getTime() - new Date(b.expiry!).getTime()
      )
      .slice(0, 1);
    
    // Get some stock futures
    const stockFutures = scrips
      .filter((s: ScripData) => 
        s.exch_seg === "NFO" && 
        s.instrumenttype === "FUTSTK" &&
        ["RELIANCE", "TCS", "INFY"].includes(s.name) &&
        s.expiry
      )
      .sort((a: ScripData, b: ScripData) => 
        new Date(a.expiry!).getTime() - new Date(b.expiry!).getTime()
      )
      .reduce((acc: ScripData[], curr: ScripData) => {
        if (!acc.find((item: ScripData) => item.name === curr.name)) {
          acc.push(curr);
        }
        return acc;
      }, [])
      .slice(0, 3);
    
    // Get Nifty Options (ATM strikes)
    const niftyOptions = scrips
      .filter((s: ScripData) => 
        s.exch_seg === "NFO" && 
        s.instrumenttype === "OPTIDX" && 
        s.name === "NIFTY" &&
        s.expiry &&
        s.strike
      )
      .sort((a: ScripData, b: ScripData) => 
        new Date(a.expiry!).getTime() - new Date(b.expiry!).getTime()
      )
      .slice(0, 3);
    
    // Get Bank Nifty Options
    const bankNiftyOptions = scrips
      .filter((s: ScripData) => 
        s.exch_seg === "NFO" && 
        s.instrumenttype === "OPTIDX" && 
        s.name === "BANKNIFTY" &&
        s.expiry &&
        s.strike
      )
      .sort((a: ScripData, b: ScripData) => 
        new Date(a.expiry!).getTime() - new Date(b.expiry!).getTime()
      )
      .slice(0, 3);
    
    return {
      futures: [...niftyFutures, ...bankNiftyFutures, ...finNiftyFutures, ...stockFutures],
      options: [...niftyOptions, ...bankNiftyOptions],
    };
  } catch (error) {
    console.error('Error fetching F&O tokens:', error);
    return { futures: [], options: [] };
  }
}

