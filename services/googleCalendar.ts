
const GOOGLE_CONFIG_STORAGE_KEY = 'fizmo_google_config';

export interface GoogleConfig {
    clientId: string;
    apiKey: string;
}

export const googleCalendarService = {
    getConfig: (): GoogleConfig | null => {
        const stored = localStorage.getItem(GOOGLE_CONFIG_STORAGE_KEY);
        return stored ? JSON.parse(stored) : null;
    },

    saveConfig: (config: GoogleConfig) => {
        localStorage.setItem(GOOGLE_CONFIG_STORAGE_KEY, JSON.stringify(config));
    },

    // Placeholder for when manual fetch is needed
    fetchFromGoogle: async (): Promise<any[]> => {
        return [];
    },

    // Disabled invoke-based functions
    exchangeCodeForRefreshToken: async (userId: string, code: string) => {
        console.warn("Exchange code functionality is currently disabled.");
        return true;
    },

    toggleBackgroundSync: async (userId: string, enabled: boolean) => {
        console.warn("Background sync toggle is currently disabled.");
    },

    triggerServerSync: async (userId: string) => {
        console.warn("Server-side sync functionality is currently disabled.");
        return { success: true };
    }
};
