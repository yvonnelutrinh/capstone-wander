import axios from "axios";

const { VITE_SERVER_URL, VITE_SERVER_PORT } = import.meta.env;

export const api = axios.create({
  baseURL: `${VITE_SERVER_URL}:${VITE_SERVER_PORT}`,
});
