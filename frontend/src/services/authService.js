import axios from "axios";

const API_URL = "http://localhost:5000/api/users/";

// Register user
export const register = async (name, email, password) => {
  const { data } = await axios.post(API_URL + "register", {
    name,
    email,
    password,
  });
  localStorage.setItem("token", data.token);
  return data;
};

// Login user
export const login = async (email, password) => {
  const { data } = await axios.post(API_URL + "login", {
    email,
    password,
  });
  localStorage.setItem("token", data.token);
  return data;
};

// Logout
export const logout = () => {
  localStorage.removeItem("token");
};
