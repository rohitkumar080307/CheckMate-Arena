
const API_URL =
  (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

const apiRequest = async (endpoint, token) => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
};

export const fetchMyProfile = (token) =>
  apiRequest("/api/stats/profile", token);

export const fetchLeaderboard = (token) =>
  apiRequest("/api/stats/leaderboard", token);

export const fetchGameHistory = (token, page = 1) =>
  apiRequest(`/api/stats/history?page=${page}&limit=10`, token);
