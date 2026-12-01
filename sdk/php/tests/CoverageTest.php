<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Tests;

use Tokuly\Sdk\Client\ServiceClient;
use Tokuly\Sdk\Generated\DescriptorInfo;
use Tokuly\Sdk\Generated\ServiceMap;
use Tokuly\Sdk\Message;
use Tokuly\Sdk\Tests\Support\Assert;

/**
 * The SDK must expose the complete API surface (123 services / 1156 RPCs):
 * every service has a client, every RPC has a typed method and descriptor
 * metadata, and every request/response type has a generated message class.
 */
final class CoverageTest
{
    /** @var array<string,mixed> */
    private array $api;

    /** @var array<string,mixed> */
    private array $catalog;

    public function __construct()
    {
        $this->api = json_decode(
            (string) file_get_contents(dirname(__DIR__, 2) . '/ir/api.json'),
            true,
            512,
            \JSON_THROW_ON_ERROR
        );
        $this->catalog = json_decode(
            (string) file_get_contents(dirname(__DIR__, 2) . '/catalog/rpcs.json'),
            true,
            512,
            \JSON_THROW_ON_ERROR
        );
    }

    public function test_descriptor_revision_matches(): void
    {
        Assert::same($this->api['descriptorSha256'], $this->catalog['descriptorSha256']);
        Assert::same($this->api['descriptorSha256'], DescriptorInfo::DESCRIPTOR_SHA256);
    }

    public function test_counts_match_source_of_truth(): void
    {
        Assert::same(123, DescriptorInfo::SERVICE_COUNT);
        Assert::same(1156, DescriptorInfo::METHOD_COUNT);
        Assert::same(count($this->api['messages']), DescriptorInfo::MESSAGE_COUNT);
        Assert::same(count($this->api['enums']), DescriptorInfo::ENUM_COUNT);
        Assert::same((int) $this->catalog['serviceCount'], DescriptorInfo::SERVICE_COUNT);
        Assert::same((int) $this->catalog['methodCount'], DescriptorInfo::METHOD_COUNT);
    }

    public function test_every_service_has_a_client(): void
    {
        $map = ServiceMap::clients();
        Assert::same(123, count($map));
        foreach ($this->api['services'] as $fullName => $service) {
            Assert::true(isset($map[$fullName]), "missing client for {$fullName}");
            $class = $map[$fullName];
            Assert::true(class_exists($class), "client class missing: {$class}");
            Assert::true(is_subclass_of($class, ServiceClient::class), "{$class} must extend ServiceClient");
            Assert::same($fullName, $class::SERVICE_NAME);
        }
    }

    public function test_every_rpc_has_metadata_and_typed_method(): void
    {
        $checked = 0;
        $streaming = 0;
        foreach ($this->api['services'] as $fullName => $service) {
            $class = ServiceMap::clients()[$fullName];
            $reflection = new \ReflectionClass($class);
            foreach ($service['methods'] as $method) {
                $name = $method['name'];
                $camel = $method['camelName'];
                Assert::true(isset($class::METHODS[$name]), "missing METHODS entry {$fullName}/{$name}");
                $meta = $class::METHODS[$name];
                Assert::same($method['kind'], $meta['kind']);
                Assert::same($method['path'], $meta['path']);
                Assert::same('/' . $fullName . '/' . $name, $meta['path']);
                Assert::true($reflection->hasMethod($camel), "missing method {$class}::{$camel}");
                $checked++;
                if ($method['kind'] === 'server_streaming') {
                    $streaming++;
                }
            }
        }
        Assert::same(1156, $checked);
        Assert::same(4, $streaming);
    }

    public function test_every_message_and_enum_type_exists(): void
    {
        $messageClasses = 0;
        foreach ($this->api['messages'] as $fullName => $message) {
            if (($message['mapEntry'] ?? false) === true) {
                continue; // represented as PHP arrays, not classes
            }
            $class = $this->classFor($fullName, $message['name'], 'Generated');
            Assert::true(class_exists($class), "message class missing: {$class}");
            Assert::true(is_subclass_of($class, Message::class), "{$class} must extend Message");
            Assert::same($fullName, $class::FULL_NAME);
            $messageClasses++;
        }
        foreach ($this->api['enums'] as $fullName => $enum) {
            $class = $this->classFor($fullName, $enum['name'], 'Generated');
            Assert::true(class_exists($class), "enum class missing: {$class}");
            foreach ($enum['values'] as $value) {
                Assert::true(defined("{$class}::{$value['name']}"), "missing constant {$class}::{$value['name']}");
                Assert::same($value['number'], constant("{$class}::{$value['name']}"));
            }
        }
        Assert::same(3002, $messageClasses);
    }

    public function test_streaming_methods_return_iterables(): void
    {
        $found = 0;
        foreach (ServiceMap::clients() as $fullName => $class) {
            $service = $this->api['services'][$fullName];
            $reflection = new \ReflectionClass($class);
            foreach ($service['methods'] as $method) {
                if ($method['kind'] !== 'server_streaming') {
                    continue;
                }
                $returnType = (string) $reflection->getMethod($method['camelName'])->getReturnType();
                Assert::same('iterable', $returnType, "{$class}::{$method['camelName']}");
                $found++;
            }
        }
        Assert::same(4, $found);
    }

    private function classFor(string $fullName, string $short, string $root): string
    {
        $package = substr($fullName, 0, strrpos($fullName, '.'));
        $segments = array_map('ucfirst', array_slice(explode('.', $package), 1));
        return 'Tokuly\\Sdk\\' . $root . '\\' . implode('\\', $segments) . '\\' . $short;
    }
}
