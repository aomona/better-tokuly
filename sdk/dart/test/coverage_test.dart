// Coverage tests: the generated registry must match the compiler-derived
// catalog exactly (service/method counts are read from the catalog itself,
// never hard-coded), and every service must be constructible through
// [tokulyServiceClientFactories].
library;

import 'dart:convert';

import 'package:test/test.dart';
import 'package:tokuly/tokuly.dart';

import 'support.dart';

Map<String, dynamic> _catalog() {
  final file = repoFile('sdk/catalog/rpcs.json');
  return json.decode(file.readAsStringSync()) as Map<String, dynamic>;
}

void main() {
  group('API coverage', () {
    late Map<String, dynamic> catalog;
    late List<Map<String, dynamic>> services;

    setUpAll(() {
      catalog = _catalog();
      services = (catalog['services'] as List)
          .map((s) => Map<String, dynamic>.from(s as Map))
          .toList();
    });

    test('catalog is internally consistent', () {
      expect(catalog['serviceCount'], services.length);
      final methods = services.expand((s) => (s['methods'] as List)
          .map((m) => Map<String, dynamic>.from(m as Map)));
      expect(catalog['methodCount'], methods.length);
      expect(methods.length, greaterThan(0));
      final streaming =
          methods.where((m) => m['kind'] == 'server_streaming').toList();
      for (final m in streaming) {
        expect(m['serverStreaming'], isTrue);
      }
    });

    test('generated registry matches the catalog exactly', () {
      final registry = <String, TokulyServiceDescriptor>{};
      for (final descriptor in tokulyServiceDescriptors) {
        expect(registry, isNot(contains(descriptor.name)),
            reason: 'duplicate descriptor ${descriptor.name}');
        registry[descriptor.name] = descriptor;
      }
      expect(registry, hasLength(services.length));

      for (final service in services) {
        final descriptor = registry[service['name'] as String];
        expect(descriptor, isNotNull,
            reason: 'missing service ${service['name']}');
        final expectedMethods = (service['methods'] as List)
            .map((m) => Map<String, dynamic>.from(m as Map))
            .toList();
        expect(descriptor!.methods, hasLength(expectedMethods.length),
            reason: 'method count for ${service['name']}');
        for (var i = 0; i < expectedMethods.length; i++) {
          final expected = expectedMethods[i];
          final actual = descriptor.methods[i];
          expect(actual.name, expected['name']);
          expect(actual.path, expected['path']);
          expect(actual.requestType, expected['requestType']);
          expect(actual.responseType, expected['responseType']);
          expect(
            actual.kind,
            expected['kind'] == 'server_streaming'
                ? TokulyMethodKind.serverStreaming
                : TokulyMethodKind.unary,
          );
        }
      }
    });

    test('descriptor SHA matches the catalog', () {
      final sha = catalog['descriptorSha256'] as String;
      expect(sha, isNotEmpty);
      // The generator stamps the same SHA into generated.dart; read it back.
      final generatedFile =
          repoFile('sdk/dart/lib/src/generated/generated.dart');
      final content = generatedFile.readAsStringSync();
      expect(content, contains(sha));
    });

    test('every service has a typed client factory', () {
      expect(tokulyServiceClientFactories, hasLength(services.length));
      expect(tokulyServiceClientGetters, hasLength(services.length));
      expect(tokulyServiceClientTypes, hasLength(services.length));
      final client = TokulyClient(baseUrl: 'https://api.tokuly.invalid');
      try {
        for (final service in services) {
          final name = service['name'] as String;
          expect(tokulyServiceClientFactories, contains(name),
              reason: 'missing factory for $name');
          final instance = tokulyServiceClientFactories[name]!(client);
          expect(
              instance.runtimeType.toString(), tokulyServiceClientTypes[name],
              reason: 'client type for $name');
        }
      } finally {
        client.close();
      }
    });

    test('every service is reachable through a TokulyClient getter', () {
      final client = TokulyClient(baseUrl: 'https://api.tokuly.invalid');
      try {
        // Spot-check one getter per domain, including the disambiguated
        // duplicate ClipService clients.
        expect(client.authService, isA<Object>());
        expect(client.spaceService, isA<Object>());
        expect(client.liveClipService, isA<Object>());
        expect(client.notesClipService, isA<Object>());
        expect(client.locationService, isA<Object>());
        expect(client.realtimeService, isA<Object>());
        expect(client.walletService, isA<Object>());
      } finally {
        client.close();
      }
    });
  });
}
