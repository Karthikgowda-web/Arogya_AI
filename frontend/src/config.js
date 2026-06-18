export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://arogya-ai-avxg.onrender.com/api";
export const SOCKET_URL = API_BASE_URL.endsWith('/api') ? API_BASE_URL.slice(0, -4) : API_BASE_URL;
