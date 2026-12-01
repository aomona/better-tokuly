import assert from 'node:assert/strict';
import test from 'node:test';
import { StringValueSchema } from '@bufbuild/protobuf/wkt';
import { Code, ConnectError, createClient } from '@connectrpc/connect';
import { createConnectTransport } from '@connectrpc/connect-node';
import { LocationService } from '../typescript/src/gen/tokuly/geo/v1/geo_pb.ts';
import { AuthService } from '../typescript/src/gen/tokuly/identity/v1/identity_pb.ts';
import { startContractServer } from './mock-server.mjs';
import { validateContract } from './validate.mjs';

function transport(baseUrl, { binary = false, token } = {}) {
  return createConnectTransport({
    baseUrl,
    httpVersion: '1.1',
    useBinaryFormat: binary,
    interceptors: [
      (next) => (request) => {
        if (token) request.header.set('authorization', `Bearer ${token}`);
        return next(request);
      },
    ],
  });
}

test('contract cases are internally valid', async () => {
  const { document, close } = await startContractServer();
  await close();
  assert.deepEqual(validateContract(document), []);
});

test('connect-node mock returns a typed unary success and records the request', async () => {
  const { url, close } = await startContractServer();
  try {
    const client = createClient(AuthService, transport(url, { token: 'contract-token' }));
    const response = await client.getAuthCapabilities({});

    assert.equal(response.capabilities?.passkeysAvailable, true);

    const recorded = await fetch(`${url}/__contract/requests`).then((res) => res.json());
    assert.equal(recorded.requests.length, 1);
    assert.equal(recorded.requests[0].path, '/tokuly.identity.v1.AuthService/GetAuthCapabilities');
    assert.equal(recorded.requests[0].headers.authorization, 'Bearer contract-token');
    assert.deepEqual(recorded.requests[0].body, {});
  } finally {
    await close();
  }
});

test('connect-node mock preserves Connect error details and x-tokuly-error', async () => {
  const { url, close } = await startContractServer();
  try {
    const client = createClient(AuthService, transport(url));

    await assert.rejects(client.checkHandle({ handle: 'rate-limited' }), (error) => {
      assert.ok(error instanceof ConnectError);
      assert.equal(error.code, Code.ResourceExhausted);
      assert.equal(error.rawMessage, 'too many handle checks');
      assert.equal(error.metadata.get('x-tokuly-error'), 'RATE_LIMITED');
      assert.equal(error.findDetails(StringValueSchema)[0]?.value, 'RATE_LIMITED');
      return true;
    });
  } finally {
    await close();
  }
});

test('connect-node mock returns a Connect error for an unmatched request body', async () => {
  const { url, close } = await startContractServer();
  try {
    const client = createClient(AuthService, transport(url));

    await assert.rejects(client.checkHandle({ handle: 'not-in-contract' }), (error) => {
      assert.ok(error instanceof ConnectError);
      assert.equal(error.code, Code.NotFound);
      assert.match(error.rawMessage, /no contract case/);
      return true;
    });
  } finally {
    await close();
  }
});

test('connect-node mock can emulate a non-compliant gateway error', async () => {
  const { url, close } = await startContractServer();
  try {
    const response = await fetch(`${url}/tokuly.identity.v1.AuthService/VerifyEmail`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: 'gateway-error' }),
    });
    assert.equal(response.status, 502);
    assert.equal(response.headers.get('content-type'), 'text/plain');
    assert.equal(await response.text(), 'bad gateway');
  } finally {
    await close();
  }
});

test('connect-node mock streams typed server-streaming messages', async () => {
  const { url, close } = await startContractServer();
  try {
    const client = createClient(LocationService, transport(url));
    const userIds = [];

    for await (const message of client.watchFriendLocations({})) {
      if (message.update.case === 'location') userIds.push(message.update.value.userId);
    }

    assert.deepEqual(userIds, ['user-1', 'user-2']);
    const recorded = await fetch(`${url}/__contract/requests`).then((res) => res.json());
    assert.equal(recorded.requests[0].streaming, true);
    assert.deepEqual(recorded.requests[0].body, {});
  } finally {
    await close();
  }
});

test('connect-node mock reports a streaming end error as ConnectError', async () => {
  const { url, close } = await startContractServer();
  try {
    const client = createClient(LocationService, transport(url));

    await assert.rejects(async () => {
      for await (const message of client.watchLiveShare({ token: 'expired-token' })) {
        void message;
      }
    }, (error) => {
      assert.ok(error instanceof ConnectError);
      assert.equal(error.code, Code.PermissionDenied);
      assert.equal(error.rawMessage, 'location sharing is disabled');
      return true;
    });
  } finally {
    await close();
  }
});
