import { createApiClient } from '../../utils/createApiClient';

const api = createApiClient();

export const settingsService = {
  // Public, read-only checkout settings (shipping/tax) — no auth required.
  async getPublicSettings() {
    const { data } = await api.get('/v1/settings');
    return data?.data || null;
  },

  async getSettings() {
    const { data } = await api.get('/v1/admin/settings');
    return data?.data || {};
  },

  async updateSettings(settings) {
    const { data } = await api.put('/v1/admin/settings', settings);
    return data?.data || {};
  },
};

export default settingsService;
