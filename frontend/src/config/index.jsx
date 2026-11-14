import axios from "axios";

export const BASE_URL =
  process.env.NEXT_PUBLIC_MEDIA_BASE_URL ||
  "https://proconnectlinkedincloneapnacollege-rquj.onrender.com";

// Existing backend API calls
export const clientServer = axios.create({
  baseURL: BASE_URL,
});

// New secure BFF API calls
export const bffClient = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

export default clientServer;
