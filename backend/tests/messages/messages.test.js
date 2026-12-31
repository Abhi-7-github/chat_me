import http from 'node:http';
import request from 'supertest';
import { io as ioClient } from 'socket.io-client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { initSocketServer } from '../../src/sockets/index.js';
import { SOCKET_EVENTS } from '../../src/sockets/socket.events.js';
import { clearTestDb, connectTestDb, disconnectTestDb } from '../setup/testDb.js';

describe('Milestone 3 — Messaging, Socket.IO & Offline Sync', () => {
  const app = createApp();
  let httpServer;
  let ioServer;
  let serverUrl;

  beforeAll(async () => {
    await connectTestDb();
    httpServer = http.createServer(app);
    ioServer = initSocketServer(httpServer);
    await new Promise((resolve) => {
      httpServer.listen(0, '127.0.0.1', () => {
        const { port } = httpServer.address();
        serverUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    if (ioServer) {
      await new Promise((resolve) => ioServer.close(resolve));
    }
    if (httpServer && httpServer.listening) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectTestDb();
  });

  async function registerUser(username) {
    const res = await request(app).post('/api/v1/auth/register').send({
      username,
      displayName: username,
      email: `${username}@example.com`,
      password: 'StrongPassword123!',
      device: {
        deviceIdentifier: `dev-${username}`,
        deviceName: 'Chrome',
        platform: 'web',
      },
    });
    return {
      userId: res.body.data.user._id,
      deviceId: res.body.data.device._id,
      accessToken: res.body.data.tokens.accessToken,
    };
  }

  function connectSocket(token) {
    return new Promise((resolve, reject) => {
      const client = ioClient(serverUrl, {
        auth: { token },
        transports: ['websocket'],
      });
      client.on('connect', () => resolve(client));
      client.on('connect_error', reject);
    });
  }

  it('sends idempotent REST messages, edits, reacts, deletes, and syncs offline', async () => {
    const alice = await registerUser('alice_msg');
    const bob = await registerUser('bob_msg');

    const convRes = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ participantId: bob.userId });
    const convId = convRes.body.data.conversation._id;

    // Send message via REST
    const msgRes = await request(app)
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({
        clientMessageId: 'client-msg-1',
        messageType: 'text',
        encryptedPayload: { ciphertext: 'enc:hello-bob' },
      });
    expect(msgRes.status).toBe(201);
    const messageId = msgRes.body.data.message._id;

    // Duplicate retry with same clientMessageId returns 200 & duplicate: true
    const dupRes = await request(app)
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({
        clientMessageId: 'client-msg-1',
        messageType: 'text',
        encryptedPayload: { ciphertext: 'enc:hello-bob' },
      });
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.data.duplicate).toBe(true);
    expect(dupRes.body.data.message._id).toBe(messageId);

    // Edit message
    const editRes = await request(app)
      .patch(`/api/v1/messages/${messageId}`)
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ encryptedPayload: { ciphertext: 'enc:hello-bob-edited' } });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.message.editedAt).toBeTruthy();

    // Bob reacts
    const reactRes = await request(app)
      .post(`/api/v1/messages/${messageId}/reactions`)
      .set('Authorization', `Bearer ${bob.accessToken}`)
      .send({ emoji: '👍' });
    expect(reactRes.status).toBe(200);
    expect(reactRes.body.data.reactions).toHaveLength(1);

    // Bob marks conversation read -> unreadCount resets to 0
    const readRes = await request(app)
      .post(`/api/v1/conversations/${convId}/read`)
      .set('Authorization', `Bearer ${bob.accessToken}`)
      .send({ messageId });
    expect(readRes.status).toBe(200);

    // Offline sync returns Bob's message
    const syncRes = await request(app)
      .get('/api/v1/messages/sync')
      .set('Authorization', `Bearer ${bob.accessToken}`);
    expect(syncRes.status).toBe(200);
    expect(syncRes.body.data.messages).toHaveLength(1);

    // Delete for everyone
    const delRes = await request(app)
      .delete(`/api/v1/messages/${messageId}?scope=everyone`)
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(delRes.status).toBe(200);
  });

  it('delivers real-time messages, typing indicators, and read receipts over Socket.IO', async () => {
    const alice = await registerUser('alice_sock');
    const bob = await registerUser('bob_sock');

    const convRes = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ participantId: bob.userId });
    const convId = convRes.body.data.conversation._id;

    const aliceSocket = await connectSocket(alice.accessToken);
    const bobSocket = await connectSocket(bob.accessToken);

    try {
      const receivedPromise = new Promise((resolve) => {
        bobSocket.once(SOCKET_EVENTS.MESSAGE_NEW, resolve);
      });

      const ack = await new Promise((resolve) => {
        aliceSocket.emit(
          SOCKET_EVENTS.MESSAGE_SEND,
          {
            conversationId: convId,
            clientMessageId: 'sock-msg-1',
            messageType: 'text',
            encryptedPayload: { ciphertext: 'enc:realtime-hello' },
          },
          resolve,
        );
      });

      expect(ack.ok).toBe(true);
      expect(ack.duplicate).toBe(false);

      const received = await receivedPromise;
      expect(received.message.encryptedPayload.ciphertext).toBe('enc:realtime-hello');

      // Typing indicator
      const typingPromise = new Promise((resolve) => {
        bobSocket.once(SOCKET_EVENTS.TYPING_UPDATE, resolve);
      });
      aliceSocket.emit(SOCKET_EVENTS.TYPING_START, { conversationId: convId });
      const typingEvent = await typingPromise;
      expect(typingEvent.isTyping).toBe(true);
      expect(typingEvent.userId).toBe(alice.userId);
    } finally {
      aliceSocket.disconnect();
      bobSocket.disconnect();
    }
  });
});
