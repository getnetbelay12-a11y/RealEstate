import { create } from 'zustand';
import { authApi, propertyApi, leadApi, inquiryApi, transactionApi, dashboardApi, setAccessToken } from '../api/client';

export const useAuthStore = create((set) => ({
  user: null,
  token: null,
  isLoading: false,
  otpPhone: null,
  setUser: (user) => set({ user }),
  setToken: (token) => {
    setAccessToken(token);
    set({ token });
  },
  requestOtp: async ({ phone, role = 'seller' }) => {
    set({ isLoading: true });
    try {
      const response = await authApi.requestOtp({ phone, role, purpose: 'login' });
      set({ isLoading: false, otpPhone: response.data.phone });
      return response.data;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },
  verifyOtp: async ({ phone, code, role = 'seller' }) => {
    set({ isLoading: true });
    try {
      const response = await authApi.verifyOtp({ phone, code, role, purpose: 'login' });
      setAccessToken(response.data.accessToken);
      set({
        isLoading: false,
        token: response.data.accessToken,
        user: response.data.user,
        otpPhone: response.data.user?.phone || phone,
      });
      return response.data;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },
  hydrateSession: async () => {
    const token = useAuthStore.getState().token;
    if (!token) return null;

    setAccessToken(token);
    try {
      const response = await authApi.me();
      set({ user: response.data });
      return response.data;
    } catch (error) {
      setAccessToken(null);
      set({ user: null, token: null });
      return null;
    }
  },
  logout: () => {
    setAccessToken(null);
    set({ user: null, token: null, otpPhone: null });
  },
}));

export const usePropertyStore = create((set, get) => ({
  properties: [],
  selectedProperty: null,
  isLoading: false,
  error: null,
  filters: {},
  
  fetchProperties: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const response = await propertyApi.getAll(params);
      set({ properties: response.data.properties || [], isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },
  
  fetchPropertyById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await propertyApi.getById(id);
      set({ selectedProperty: response.data, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },
  
  createProperty: async (data) => {
    set({ isLoading: true });
    try {
      const response = await propertyApi.create(data);
      const properties = [...get().properties, response.data];
      set({ properties, isLoading: false });
      return response.data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },
  
  setFilters: (filters) => set({ filters }),
  clearError: () => set({ error: null }),
}));

export const useLeadStore = create((set, get) => ({
  leads: [],
  isLoading: false,
  error: null,
  
  fetchLeads: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const response = await leadApi.getAll(params);
      set({ leads: response.data.leads || [], isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },
  
  updateLead: async (id, data) => {
    set({ isLoading: true });
    try {
      const response = await leadApi.update(id, data);
      const leads = get().leads.map(l => l._id === id ? response.data : l);
      set({ leads, isLoading: false });
      return response.data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },
}));

export const useInquiryStore = create((set, get) => ({
  inquiries: [],
  isLoading: false,
  error: null,
  
  fetchInquiries: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const response = await inquiryApi.getAll(params);
      set({ inquiries: response.data.inquiries || [], isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },
}));

export const useTransactionStore = create((set) => ({
  transactions: [],
  commissions: null,
  isLoading: false,
  error: null,
  
  fetchTransactions: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const response = await transactionApi.getAll(params);
      set({ transactions: response.data.transactions || [], isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },
  
  fetchCommissions: async (params) => {
    set({ isLoading: true });
    try {
      const response = await transactionApi.getCommissions(params);
      set({ commissions: response.data, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },
}));

export const useDashboardStore = create((set) => ({
  stats: null,
  recentActivity: [],
  isLoading: false,
  error: null,
  
  fetchDashboardStats: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await dashboardApi.getStats();
      set({ stats: response.data, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },
  
  fetchRecentActivity: async () => {
    try {
      const response = await dashboardApi.getRecentActivity();
      set({ recentActivity: response.data.activities || [] });
    } catch (error) {
      console.error('Activity fetch error:', error);
    }
  },
}));
