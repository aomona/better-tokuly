/**
 * Tokuly GAS SDK — Quickstart (paste into the Apps Script editor or push with clasp).
 *
 * Prerequisites: add `src/TokulyCore.gs` and `generated/ServiceCatalog.gs`
 * to the same Apps Script project (all `.gs` files share one global scope).
 */

var TOKULY_BASE_URL = 'https://api.tokuly.example';

function getTokulyClient() {
  var props = PropertiesService.getScriptProperties();
  return Tokuly.createClient({
    baseUrl: props.getProperty('TOKULY_BASE_URL') || TOKULY_BASE_URL,
    accessToken: props.getProperty('TOKULY_ACCESS_TOKEN') || '',
    clientPlatform: 'gas/1.0',
  });
}

function tokulyQuickstart() {
  var client = getTokulyClient();

  // 1) Unary RPC through a generated service wrapper.
  var auth = client.service('tokuly.identity.v1.AuthService');
  var capabilities = auth.getAuthCapabilities({});
  Logger.log('capabilities: ' + JSON.stringify(capabilities));

  // 2) Unary RPC with a protoJSON request object (lowerCamelCase keys,
  //    int64 as string, bytes as base64, Timestamp as RFC3339).
  var signIn = auth.signIn({
    identifier: 'alice',
    password: 'secret',
    client: {
      platform: 'PLATFORM_WEB',
      deviceName: 'Apps Script',
      appVersion: '1.0.0',
      deviceId: 'gas-1',
      locale: 'ja-JP',
      timeZone: 'Asia/Tokyo',
    },
    addAccount: false,
  });
  Logger.log('sessionId: ' + signIn.sessionId);

  // 3) Server-streaming RPC. UrlFetchApp buffers the body, so messages are
  //    collected into an array (no incremental delivery in GAS).
  var geo = client.service('tokuly.geo.v1.LocationService');
  var locations = geo.watchFriendLocations({});
  locations.forEach(function (message, index) {
    Logger.log('location[' + index + ']: ' + JSON.stringify(message));
  });

  // 4) Same stream with a per-message callback.
  var count = geo.watchLiveShare
    ? 0
    : client.forEach('tokuly.geo.v1.LocationService', 'WatchFriendLocations', {},
      function (message) { Logger.log('saw: ' + JSON.stringify(message)); });
  Logger.log('streamed messages: ' + count);
}

function tokulyErrorHandling() {
  var client = getTokulyClient();
  try {
    client.call('tokuly.identity.v1.AuthService', 'CheckHandle', { handle: 'taken' });
  } catch (e) {
    // e is a TokulyError: httpStatus / code / message / details / headers /
    // reason (x-tokuly-error) / rawBody are all preserved.
    Logger.log('status=' + e.httpStatus + ' code=' + e.code +
      ' reason=' + e.reason + ' message=' + e.message);
  }
}
