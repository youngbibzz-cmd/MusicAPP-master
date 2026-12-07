import { createContext, useContext, useEffect, useState, type ReactNode } from "react"; // React tools
import { api, getToken, setToken } from "./api"; // backend calls and token helpers
import type { Role, User } from "./types"; // data shapes

interface AuthValue { // everything we share with the whole app
  user: User | null; // the logged-in user (or null)
  loading: boolean; // true while we check a saved token
  login: (email: string, password: string) => Promise<void>; // log in
  register: (username: string, email: string, password: string, role: Role) => Promise<void>; // sign up
  applyUser: (u: User) => void; // store a user (and token) we got from the API
  logout: () => void; // log out
}

const AuthContext = createContext<AuthValue | null>(null); // the shared container

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null); // who is logged in
  const [loading, setLoading] = useState<boolean>(() => !!getToken()); // only "loading" if a token exists

  useEffect(() => { // runs once when the app starts
    if (!getToken()) return; // no token: nothing to restore
    api.me() // ask the backend who the token belongs to
      .then(setUser) // token is good: remember the user
      .catch(() => setToken(null)) // token expired or user deleted: forget it
      .finally(() => setLoading(false)); // either way we're done checking
  }, []);

  const applyUser = (u: User) => { // store a user returned by login/register/update
    if (u.token) setToken(u.token); // save the new token
    setUser(u); // remember the user
  };

  const login = async (email: string, password: string) => { // log in
    applyUser(await api.login({ email, password })); // call the API, then store the result
  };

  const register = async (username: string, email: string, password: string, role: Role) => { // sign up
    applyUser(await api.register({ username, email, password, role })); // call the API, then store the result
  };

  const logout = () => { // log out
    setToken(null); // delete the saved token
    setUser(null); // forget the user
  };

  return ( // share everything with the app
    <AuthContext.Provider value={{ user, loading, login, register, applyUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthValue { // shortcut hook used by components
  const ctx = useContext(AuthContext); // read the container
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>"); // catch setup mistakes
  return ctx; // hand it back
}