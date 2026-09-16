import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("th_token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

export const wsUrl = (path) => {
  const u = new URL(BACKEND_URL);
  const proto = u.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${u.host}/api${path}`;
};

export const getNearbyPlaces = async ({ latitude, longitude, radius = 5000, category = "pharmacy" }) => {
  const { data } = await api.get("/locations/nearby", {
    params: { lat: latitude, lon: longitude, radius, category }
  });
  return data;
};
