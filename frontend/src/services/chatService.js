import apiClient from './apiClient';

/**
 * Chat, Contacts, Groups, Calls, and Devices Service Layer.
 *
 * Each method documents the corresponding Express.js REST endpoint so backend
 * integration can be swapped in without modifying UI components.
 */
export const chatService = {
  async fetchConversations() {
    // Target endpoint: GET /api/conversations
    return apiClient.get('/conversations');
  },

  async sendMessage(conversationId, payload) {
    // Target endpoint: POST /api/conversations/:id/messages
    return apiClient.post(`/conversations/${conversationId}/messages`, payload);
  },

  async fetchContacts() {
    // Target endpoint: GET /api/contacts
    return apiClient.get('/contacts');
  },

  async fetchDevices() {
    // Target endpoint: GET /api/devices
    return apiClient.get('/devices');
  },

  async revokeDevice(deviceId) {
    // Target endpoint: DELETE /api/devices/:id
    return apiClient.delete(`/devices/${deviceId}`);
  },
};
