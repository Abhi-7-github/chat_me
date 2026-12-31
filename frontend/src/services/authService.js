import apiClient from './apiClient';

/**
 * Authentication Service (Frontend Demo + Backend Integration Ready)
 *
 * Replace the mock implementations below with real `apiClient.post(...)` calls
 * when connecting to the Node.js + Express + JWT backend.
 */
const USE_MOCK_AUTH = true;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const authService = {
  /**
   * POST /api/auth/login
   */
  async login({ identifier, password, rememberMe }) {
    if (!USE_MOCK_AUTH) {
      const { data } = await apiClient.post('/auth/login', { identifier, password, rememberMe });
      return data;
    }

    await wait(550);
    if (!identifier || !password || password.length < 4) {
      throw new Error('Invalid credentials. Please check your email/phone and password.');
    }

    return {
      accessToken: 'mock_jwt_access_token',
      refreshToken: 'mock_jwt_refresh_token',
      user: {
        id: 'usr_alex_01',
        fullName: 'Alex Lee',
        username: '@alexlee',
        email: identifier.includes('@') ? identifier : 'alex@leechat.dev',
        phone: '+91 98765 43210',
        about: 'Building Lee Chat — Connect Without Limits.',
        avatarColor: '#172D75',
        initials: 'AL',
        status: 'Online',
      },
    };
  },

  /**
   * POST /api/auth/register
   */
  async register(payload) {
    if (!USE_MOCK_AUTH) {
      const { data } = await apiClient.post('/auth/register', payload);
      return data;
    }

    await wait(650);
    return {
      requiresOtp: true,
      destination: payload.email || payload.phone,
      message: 'Verification code sent.',
    };
  },

  /**
   * POST /api/auth/verify-otp
   */
  async verifyOtp({ code }) {
    if (!USE_MOCK_AUTH) {
      const { data } = await apiClient.post('/auth/verify-otp', { code });
      return data;
    }

    await wait(500);
    if (code === '000000') {
      throw new Error('Invalid or expired 6-digit OTP code.');
    }
    return { verified: true };
  },

  /**
   * POST /api/auth/forgot-password
   */
  async requestPasswordReset({ email }) {
    if (!USE_MOCK_AUTH) {
      const { data } = await apiClient.post('/auth/forgot-password', { email });
      return data;
    }

    await wait(500);
    return { sent: true, email };
  },
};
