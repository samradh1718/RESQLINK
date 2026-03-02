import api from "../api";

// Fetch disasters (protected)
export const getDisasters = async () => {
  const { data } = await api.get("/disasters");
  return data;
};

// Fetch reports (protected)
export const getReports = async () => {
  const { data } = await api.get("/reports");
  return data;
};

// Get current user profile
export const getProfile = async () => {
  const { data } = await api.get("/users/me");
  return data;
};
