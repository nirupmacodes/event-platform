import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  // undefined = still checking, null = logged out
  const [organization, setOrganization] = useState(undefined);

  useEffect(() => {
    api.get('/auth/me').then(
      (data) => setOrganization(data.organization),
      () => setOrganization(null),
    );
  }, []);

  const value = {
    organization,
    async login(credentials) {
      setOrganization((await api.post('/auth/login', credentials)).organization);
    },
    async signup(formData) {
      setOrganization((await api.post('/auth/signup', formData)).organization);
    },
    async logout() {
      await api.post('/auth/logout');
      setOrganization(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
