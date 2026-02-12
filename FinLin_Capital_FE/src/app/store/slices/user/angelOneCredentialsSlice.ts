import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface AngelOneCredentials {
  clientCode: string;
  apiKey: string;
}

export interface AngelOneCredentialsState extends AngelOneCredentials {
  isConfigured: boolean;
}

// Load from localStorage on initialization
const loadFromLocalStorage = (): AngelOneCredentialsState => {
  if (typeof window === "undefined") {
    return {
      clientCode: "",
      apiKey: "",
      isConfigured: false,
    };
  }

  try {
    const storedClientCode = localStorage.getItem("angelOne_clientCode");
    const storedApiKey = localStorage.getItem("angelOne_apiKey");
    
    const clientCode = storedClientCode || "";
    const apiKey = storedApiKey || "";
    
    return {
      clientCode,
      apiKey,
      isConfigured: Boolean(clientCode && apiKey),
    };
  } catch (error) {
    console.error("❌ Error loading AngelOne credentials from localStorage:", error);
    return {
      clientCode: "",
      apiKey: "",
      isConfigured: false,
    };
  }
};

// Save to localStorage helper
const saveToLocalStorage = (clientCode: string, apiKey: string) => {
  if (typeof window === "undefined") return;
  
  try {
    if (clientCode) {
      localStorage.setItem("angelOne_clientCode", clientCode);
    } else {
      localStorage.removeItem("angelOne_clientCode");
    }
    
    if (apiKey) {
      localStorage.setItem("angelOne_apiKey", apiKey);
    } else {
      localStorage.removeItem("angelOne_apiKey");
    }
    
    console.log("💾 Saved AngelOne credentials to localStorage");
  } catch (error) {
    console.error("❌ Error saving AngelOne credentials to localStorage:", error);
  }
};

const initialState: AngelOneCredentialsState = loadFromLocalStorage();

export const angelOneCredentialsSlice = createSlice({
  name: "angelOneCredentials",
  initialState,
  reducers: {
    setClientCode: (state, action: PayloadAction<string>) => {
      state.clientCode = action.payload;
      state.isConfigured = Boolean(state.clientCode && state.apiKey);
      
      // Save to localStorage
      saveToLocalStorage(state.clientCode, state.apiKey);
      
      if (typeof window !== "undefined") {
        console.log("📝 Client Code set and saved to localStorage:", action.payload);
      }
    },
    
    setApiKey: (state, action: PayloadAction<string>) => {
      state.apiKey = action.payload;
      state.isConfigured = Boolean(state.clientCode && state.apiKey);
      
      // Save to localStorage
      saveToLocalStorage(state.clientCode, state.apiKey);
      
      if (typeof window !== "undefined") {
        console.log("🔑 API Key set and saved to localStorage");
      }
    },
    
    setCredentials: (state, action: PayloadAction<AngelOneCredentials>) => {
      state.clientCode = action.payload.clientCode;
      state.apiKey = action.payload.apiKey;
      state.isConfigured = Boolean(state.clientCode && state.apiKey);
      
      // Save to localStorage
      saveToLocalStorage(state.clientCode, state.apiKey);
      
      if (typeof window !== "undefined") {
        console.log("✅ AngelOne credentials configured and saved to localStorage");
      }
    },
    
    clearCredentials: (state) => {
      state.clientCode = "";
      state.apiKey = "";
      state.isConfigured = false;
      
      // Clear from localStorage
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("angelOne_clientCode");
          localStorage.removeItem("angelOne_apiKey");
          console.log("🗑️ AngelOne credentials cleared from localStorage");
        } catch (error) {
          console.error("❌ Error clearing AngelOne credentials from localStorage:", error);
        }
      }
    },
  },
});

export const {
  setClientCode,
  setApiKey,
  setCredentials,
  clearCredentials,
} = angelOneCredentialsSlice.actions;

export default angelOneCredentialsSlice.reducer;

