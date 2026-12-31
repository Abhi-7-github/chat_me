import apiClient from './apiClient';

export const chatService = {
  // Conversations
  async fetchConversations(params = {}) {
    const { data } = await apiClient.get('/conversations', { params });
    return data?.data || data;
  },

  async createDirectConversation(participantId) {
    const { data } = await apiClient.post('/conversations', { participantId });
    return data?.data || data;
  },

  async updateConversationPreferences(conversationId, preferences) {
    const { data } = await apiClient.patch(
      `/conversations/${conversationId}/preferences`,
      preferences,
    );
    return data?.data || data;
  },

  // Messages
  async fetchMessages(conversationId, params = { limit: 50 }) {
    const { data } = await apiClient.get(`/conversations/${conversationId}/messages`, {
      params,
    });
    return data?.data || data;
  },

  async sendMessage(conversationId, payload) {
    const { data } = await apiClient.post(
      `/conversations/${conversationId}/messages`,
      payload,
    );
    return data?.data || data;
  },

  async markConversationRead(conversationId, messageId) {
    const { data } = await apiClient.post(`/conversations/${conversationId}/read`, {
      ...(messageId ? { messageId } : {}),
    });
    return data?.data || data;
  },

  async toggleReaction(messageId, emoji) {
    const { data } = await apiClient.post(`/messages/${messageId}/reactions`, { emoji });
    return data?.data || data;
  },

  async toggleStarMessage(messageId) {
    const { data } = await apiClient.post(`/messages/${messageId}/star`);
    return data?.data || data;
  },

  // Groups
  async fetchGroups() {
    const { data } = await apiClient.get('/groups');
    return data?.data || data;
  },

  async createGroup(payload) {
    const { data } = await apiClient.post('/groups', payload);
    return data?.data || data;
  },

  async addGroupMembers(groupId, memberIds) {
    const { data } = await apiClient.post(`/groups/${groupId}/members`, { memberIds });
    return data?.data || data;
  },

  async removeGroupMember(groupId, userId) {
    const { data } = await apiClient.delete(`/groups/${groupId}/members/${userId}`);
    return data?.data || data;
  },

  // Contacts
  async fetchContacts() {
    const { data } = await apiClient.get('/contacts');
    return data?.data || data;
  },

  async addContact(payload) {
    const { data } = await apiClient.post('/contacts', payload);
    return data?.data || data;
  },

  // Devices
  async fetchDevices() {
    const { data } = await apiClient.get('/devices');
    return data?.data || data;
  },

  async revokeDevice(deviceId) {
    const { data } = await apiClient.delete(`/devices/${deviceId}`);
    return data?.data || data;
  },

  // Calls
  async fetchCalls() {
    const { data } = await apiClient.get('/calls');
    return data?.data || data;
  },

  async startCall(payload) {
    const { data } = await apiClient.post('/calls', payload);
    return data?.data || data;
  },

  async updateCallStatus(callId, status) {
    const { data } = await apiClient.patch(`/calls/${callId}/status`, { status });
    return data?.data || data;
  },

  // Users & Search & Privacy
  async getMyProfile() {
    const { data } = await apiClient.get('/users/me');
    return data?.data || data;
  },

  async updateMyProfile(updates) {
    const { data } = await apiClient.patch('/users/me', updates);
    return data?.data || data;
  },

  async searchUsers(q) {
    const { data } = await apiClient.get('/search/users', { params: { q } });
    return data?.data || data;
  },

  async getPrivacySettings() {
    const { data } = await apiClient.get('/privacy/settings');
    return data?.data || data;
  },

  async updatePrivacySettings(partial) {
    const { data } = await apiClient.patch('/privacy/settings', partial);
    return data?.data || data;
  },

  // Media
  async uploadMedia(conversationId, file) {
    const formData = new FormData();
    formData.append('conversationId', conversationId);
    formData.append('file', file);
    const { data } = await apiClient.post('/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data?.data || data;
  },

  async downloadMediaBlob(attachmentId) {
    const response = await apiClient.get(`/media/${attachmentId}/download`, {
      responseType: 'blob',
    });
    return response.data;
  },
};
