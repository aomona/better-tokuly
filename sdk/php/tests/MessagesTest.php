<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Tests;

use Tokuly\Sdk\Generated\Ask\V1\BlockSenderRequest;
use Tokuly\Sdk\Generated\Common\V1\PageRequest;
use Tokuly\Sdk\Generated\Identity\V1\ClientInfo;
use Tokuly\Sdk\Generated\Identity\V1\SignInRequest;
use Tokuly\Sdk\Generated\Social\V1\UpdateFollowPrefsRequest;
use Tokuly\Sdk\Generated\Stamp\V1\CutOutSubjectRequest;
use Tokuly\Sdk\Message;
use Tokuly\Sdk\Tests\Support\Assert;

/** Fixture covering every scalar kind, nesting, enums, maps and timestamps. */
final class KitchenSink extends Message
{
    public ?string $name = null;
    public ?bool $flag = null;
    public ?int $count32 = null;
    public string|int|null $big = null;
    public ?float $ratio = null;
    public ?string $blob = null;
    /** @var list<string> */
    public array $tags = [];
    /** @var list<PageRequest> */
    public array $pages = [];
    public ?PageRequest $page = null;
    public ?\DateTimeImmutable $at = null;
    /** @var array<string,string> */
    public array $labels = [];
    /** @var array<string,int> */
    public array $scores = [];

    protected static function fieldDefs(): array
    {
        return [
            ['name', 'name', 1, 'string', 'optional', null],
            ['flag', 'flag', 2, 'bool', 'optional', null],
            ['count32', 'count32', 3, 'int32', 'optional', null],
            ['big', 'big', 4, 'int64', 'optional', null],
            ['ratio', 'ratio', 5, 'double', 'optional', null],
            ['blob', 'blob', 6, 'bytes', 'optional', null],
            ['tags', 'tags', 7, 'string', 'repeated', null],
            ['pages', 'pages', 8, 'message', 'repeated', ['message', PageRequest::class]],
            ['page', 'page', 9, 'message', 'optional', ['message', PageRequest::class]],
            ['at', 'at', 10, 'message', 'optional', 'timestamp'],
            ['labels', 'labels', 11, 'message', 'repeated', ['map', 'string', 'string', null]],
            ['scores', 'scores', 12, 'message', 'repeated', ['map', 'string', 'int32', null]],
        ];
    }
}

/**
 * protoJSON codec: lowerCamelCase names, nested messages, enums, repeated
 * fields, int64-as-string, bytes-as-base64, Timestamp, oneof, maps,
 * unknown-field tolerance, and range validation.
 */
final class MessagesTest
{
    public function test_empty_message_serializes_to_empty_object(): void
    {
        $request = new PageRequest();
        Assert::same([], $request->toArray());
        Assert::same('{}', $request->toJson());
        $decoded = PageRequest::fromArray([]);
        Assert::null($decoded->limit);
        Assert::null($decoded->cursor);
    }

    public function test_snake_and_camel_inputs_are_both_accepted(): void
    {
        $a = new \Tokuly\Sdk\Generated\Spaces\V1\UpdateSpaceRequest([
            'space_id' => 'space-1',
            'title' => 'x',
        ]);
        $b = new \Tokuly\Sdk\Generated\Spaces\V1\UpdateSpaceRequest([
            'spaceId' => 'space-1',
            'title' => 'x',
        ]);
        Assert::equal($a->toArray(), $b->toArray());
        Assert::same('space-1', $a->toArray()['spaceId']);
    }

    public function test_nested_message_and_lower_camel_names(): void
    {
        $request = SignInRequest::fromArray([
            'identifier' => 'alice',
            'password' => 'secret',
            'client' => [
                'platform' => 'PLATFORM_ANDROID',
                'deviceName' => 'Pixel 10',
                'appVersion' => '1.0.0',
                'deviceId' => 'device-1',
                'locale' => 'ja-JP',
                'timeZone' => 'Asia/Tokyo',
            ],
            'addAccount' => false,
        ]);
        Assert::instanceOf(ClientInfo::class, $request->client);
        Assert::same('PLATFORM_ANDROID', $request->client->platform);
        $json = $request->toArray();
        Assert::same('Pixel 10', $json['client']['deviceName']);
        Assert::same('Asia/Tokyo', $json['client']['timeZone']);
        Assert::true(array_key_exists('addAccount', $json));
    }

    public function test_enum_accepts_name_and_number(): void
    {
        $byName = ClientInfo::fromArray(['platform' => 'PLATFORM_IOS']);
        Assert::same('PLATFORM_IOS', $byName->platform);
        Assert::same(['platform' => 'PLATFORM_IOS'], $byName->toArray());

        $byNumber = ClientInfo::fromArray(['platform' => 0]);
        Assert::same(0, $byNumber->platform);

        Assert::throws(\InvalidArgumentException::class, fn() => ClientInfo::fromArray(['platform' => 'PLATFORM_NOPE']));
    }

    public function test_enum_class_helpers(): void
    {
        $class = \Tokuly\Sdk\Generated\Common\V1\Platform::class;
        Assert::true($class::valueFor('PLATFORM_ANDROID') !== null);
        Assert::same('PLATFORM_ANDROID', $class::nameFor($class::valueFor('PLATFORM_ANDROID')));
        Assert::null($class::nameFor(999999));
        Assert::null($class::valueFor('PLATFORM_NOPE'));
    }

    public function test_repeated_fields(): void
    {
        $request = \Tokuly\Sdk\Generated\Spaces\V1\UpdateSpaceRequest::fromArray([
            'spaceId' => 'space-1',
            'tags' => ['study', 'friends'],
        ]);
        Assert::same(['study', 'friends'], $request->tags);
        Assert::same(['study', 'friends'], $request->toArray()['tags']);
    }

    public function test_int64_uses_string_on_the_wire(): void
    {
        $request = UpdateFollowPrefsRequest::fromArray([
            'userId' => 'user-1',
            'muted' => true,
            'muteSeconds' => '3600',
            'notifyLevel' => 'FOLLOW_NOTIFY_LEVEL_ALL',
        ]);
        Assert::same('3600', $request->mute_seconds);
        Assert::same('3600', $request->toArray()['muteSeconds']);

        $fromInt = UpdateFollowPrefsRequest::fromArray(['userId' => 'u', 'muteSeconds' => 3600]);
        Assert::same('3600', $fromInt->toArray()['muteSeconds']);
    }

    public function test_bytes_use_base64_on_the_wire(): void
    {
        $request = CutOutSubjectRequest::fromArray(['image' => 'AQID']);
        Assert::same("\x01\x02\x03", $request->image);
        Assert::same('AQID', $request->toArray()['image']);

        Assert::throws(\InvalidArgumentException::class, fn() => CutOutSubjectRequest::fromArray(['image' => '!!!not-base64!!!']));
    }

    public function test_real_oneof_serializes_exactly_one_member(): void
    {
        $request = BlockSenderRequest::fromArray(['questionId' => 'question-1']);
        Assert::same(['questionId' => 'question-1'], $request->toArray());
        Assert::null($request->prompt_response_id);
        Assert::null($request->flame_id);
    }

    public function test_timestamp_round_trip(): void
    {
        $fixture = KitchenSink::fromArray(['at' => '2026-12-01T10:00:00Z']);
        Assert::instanceOf(\DateTimeImmutable::class, $fixture->at);
        Assert::same('2026-12-01T10:00:00Z', $fixture->toArray()['at']);

        $fractional = KitchenSink::fromArray(['at' => '2026-12-01T10:00:00.5Z']);
        Assert::same('2026-12-01T10:00:00.5Z', $fractional->toArray()['at']);

        $fromObject = new KitchenSink(['at' => new \DateTimeImmutable('2026-12-01T10:00:00+00:00')]);
        Assert::same('2026-12-01T10:00:00Z', $fromObject->toArray()['at']);

        Assert::throws(\InvalidArgumentException::class, fn() => KitchenSink::fromArray(['at' => 'not-a-date']));
    }

    public function test_double_special_values(): void
    {
        $fixture = KitchenSink::fromArray(['ratio' => 'Infinity']);
        Assert::same(\INF, $fixture->ratio);
        Assert::same('Infinity', $fixture->toArray()['ratio']);

        $nan = KitchenSink::fromArray(['ratio' => 'NaN']);
        Assert::same('NaN', $nan->toArray()['ratio']);
    }

    public function test_maps_and_nested_repeated(): void
    {
        $fixture = KitchenSink::fromArray([
            'labels' => ['env' => 'prod'],
            'scores' => ['a' => 1],
            'pages' => [['limit' => 10, 'cursor' => 'c'], ['limit' => 5]],
            'page' => ['limit' => 3],
        ]);
        Assert::same(['env' => 'prod'], $fixture->toArray()['labels']);
        Assert::same([['limit' => 10, 'cursor' => 'c'], ['limit' => 5]], $fixture->toArray()['pages']);
        Assert::same(['limit' => 3], $fixture->toArray()['page']);
    }

    public function test_unknown_fields_are_ignored(): void
    {
        $request = PageRequest::fromArray(['limit' => 10, 'futureField' => 'x']);
        Assert::same(10, $request->limit);
        Assert::same(['limit' => 10], $request->toArray());
    }

    public function test_int32_range_is_validated(): void
    {
        Assert::throws(\InvalidArgumentException::class, fn() => KitchenSink::fromArray(['count32' => 2147483648]));
        Assert::throws(\InvalidArgumentException::class, fn() => KitchenSink::fromArray(['count32' => 'nope']));
        $ok = KitchenSink::fromArray(['count32' => '42']);
        Assert::same(42, $ok->count32);
    }

    public function test_json_helpers(): void
    {
        $request = PageRequest::fromArray(['limit' => 10]);
        $json = $request->toJson();
        Assert::same(['limit' => 10], json_decode($json, true));
        Assert::equal($request->toArray(), PageRequest::fromJson($json)->toArray());
        Assert::throws(\InvalidArgumentException::class, fn() => PageRequest::fromJson('{{{'));
    }

    public function test_wrong_message_type_is_rejected(): void
    {
        Assert::throws(\InvalidArgumentException::class, fn() => SignInRequest::fromArray(['client' => 'nope']));
    }
}
