export const API_BASE = import.meta.env.VITE_API_BASE ?? (import.meta.env.VITE_HOSTED === "1" ? window.location.origin : "http://localhost:8000");

