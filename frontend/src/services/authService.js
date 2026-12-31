import apiClient from './apiClient';

const ACCESS_TOKEN_KEY = 'lee_chat_access_token';
const REFRESH_TOKEN_KEY = 'lee_chat_refresh_token';
const DEVICE_ID_KEY = 'lee_chat_device_id';
const PENDING_USER_KEY = 'lee_chat_pending_user';

function getOrCreateDeviceInfo() {
  let deviceIdentifier = localStorage.getItem(DEVICE_ID_KEY);
  if (!deviceIdentifier) {
    deviceIdentifier =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? `web-${crypto.randomUUID()}`
        : `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(DEVICE_ID_KEY, deviceIdentifier);
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  let browser = 'Web Browser';
  if (ua.includes('Edg/')) browser = 'Edge on Web';
  else if (ua.includes('Chrome/')) browser = 'Chrome on Web';
  else if (ua.includes('Firefox/')) browser = 'Firefox on Web';
  else if (ua.includes('Safari/')) browser = 'Safari on Web';

  return {
    deviceIdentifier,
    deviceName: browser,
    platform: 'web',
  };
}

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'LC'
  );
}

export function mapBackendUser(user) {
  if (!user) return null;
  const fullName = user.displayName || user.username || 'Lee Chat User';
  const rawUsername = user.username || 'user';
  return {
    id: user._id || user.id,
    fullName,
    username: rawUsername.startsWith('@') ? rawUsername : `@${rawUsername}`,
    email: user.email || '',
    phone: user.phoneNumber || '',
    about: user.bio || 'Building Lee Chat — Connect Without Limits.',
    avatarUrl: user.avatarUrl || null,
    avatarColor: '#172D75',
    initials: getInitials(fullName),
    status: 'Online',
  };
}

function persistTokens(tokens) {
  if (tokens?.accessToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
  }
  if (tokens?.refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  }
}

export const authService = {
  async login({ identifier, password }) {
    const { data } = await apiClient.post('/auth/login', {
      identifier,
      password,
      device: getOrCreateDeviceInfo(),
    });

    const payload = data?.data || data;
    persistTokens(payload.tokens);

    return {
      accessToken: payload.tokens?.accessToken,
      refreshToken: payload.tokens?.refreshToken,
      user: mapBackendUser(payload.user),
      device: payload.device,
    };
  },

  async register(payload) {
    const cleanUsername = (payload.username || '')
      .trim()
      .replace(/^@/, '')
      .replace(/\s+/g, '_')
      .toLowerCase();

    const body = {
      username: cleanUsername,
      displayName: payload.fullName?.trim() || cleanUsername,
      password: payload.password,
      device: getOrCreateDeviceInfo(),
    };

    if (payload.email?.trim()) {
      body.email = payload.email.trim().toLowerCase();
    }
    if (payload.phone?.trim()) {
      const normalizedPhone = payload.phone.trim().replace(/[\s()-]/g, '');
      if (normalizedPhone) {
        body.phoneNumber = normalizedPhone;
      }
    }

    const { data } = await apiClient.post('/auth/register', body);
    const resData = data?.data || data;
    persistTokens(resData.tokens);

    const mappedUser = mapBackendUser(resData.user);
    try {
      localStorage.setItem(PENDING_USER_KEY, JSON.stringify(mappedUser));
    } catch {
      // ignore
    }

    return {
      requiresOtp: false,
      destination: body.email || body.phoneNumber,
      user: mappedUser,
      accessToken: resData.tokens?.accessToken,
      message: data?.message || 'Registration successful.',
    };
  },

  async verifyOtp({ code }) {
    if (!code || code.length < 6 || code === '000000') {
      throw new Error('Invalid or expired 6-digit OTP code.');
    }
    let user = null;
    try {
      const raw = localStorage.getItem(PENDING_USER_KEY);
      if (raw) {
        user = JSON.parse(raw);
        localStorage.removeItem(PENDING_USER_KEY);
      }
    } catch {
      // ignore
    }
    return { verified: true, user };
  },

  async requestPasswordReset({ email }) {
    return { sent: true, email };
  },

  async logout() {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network/token errors during logout
    } finally {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(PENDING_USER_KEY);
    }
  },

  getAccessToken() {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  },
};
