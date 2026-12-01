<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Tests;

use Tokuly\Sdk\ConnectEnvelope;
use Tokuly\Sdk\EnvelopeParser;
use Tokuly\Sdk\Errors\TokulyException;
use Tokuly\Sdk\Tests\Support\Assert;

/**
 * Connect envelope framing: encode/decode, concatenated frames, split feeds,
 * end frames, and rejection of truncated streams.
 */
final class EnvelopeTest
{
    public function test_data_frame_round_trip(): void
    {
        $payload = '{"location":{"userId":"user-1"}}';
        $frame = ConnectEnvelope::encodeData($payload);
        Assert::same("\x00", $frame[0]);
        Assert::same(strlen($payload), unpack('N', substr($frame, 1, 4))[1]);
        Assert::same($payload, substr($frame, 5));

        $parsed = ConnectEnvelope::parseBuffer($frame);
        Assert::same(1, count($parsed['frames']));
        Assert::same(0, $parsed['frames'][0]['flags']);
        Assert::same($payload, $parsed['frames'][0]['payload']);
        Assert::same('', $parsed['rest']);
    }

    public function test_end_flag_is_two(): void
    {
        $frame = ConnectEnvelope::encodeEnd(['metadata' => new \stdClass()]);
        Assert::same(2, ord($frame[0]));
        $parsed = ConnectEnvelope::parseBuffer($frame);
        Assert::same(ConnectEnvelope::FLAG_END, $parsed['frames'][0]['flags']);
        Assert::equal(['metadata' => []], json_decode($parsed['frames'][0]['payload'], true));
    }

    public function test_multiple_frames_in_one_buffer(): void
    {
        $buffer = ConnectEnvelope::encodeData('{"a":1}')
            . ConnectEnvelope::encodeData('{"b":2}')
            . ConnectEnvelope::encodeEnd(['metadata' => []]);
        $parsed = ConnectEnvelope::parseBuffer($buffer);
        Assert::same(3, count($parsed['frames']));
        Assert::same('{"a":1}', $parsed['frames'][0]['payload']);
        Assert::same('{"b":2}', $parsed['frames'][1]['payload']);
        Assert::same(ConnectEnvelope::FLAG_END, $parsed['frames'][2]['flags']);
        Assert::same('', $parsed['rest']);
    }

    public function test_parser_reassembles_split_frames(): void
    {
        $buffer = ConnectEnvelope::encodeData('{"location":{"userId":"user-1"}}')
            . ConnectEnvelope::encodeEnd(['metadata' => []]);
        $parser = new EnvelopeParser();
        $frames = [];
        // Feed one byte at a time: worst-case TCP segmentation.
        for ($i = 0; $i < strlen($buffer); $i++) {
            foreach ($parser->feed($buffer[$i]) as $frame) {
                $frames[] = $frame;
            }
        }
        Assert::same(2, count($frames));
        Assert::same(0, $frames[0]['flags']);
        Assert::same(2, $frames[1]['flags']);
        Assert::same(0, $parser->pendingBytes());
    }

    public function test_parser_holds_incomplete_frame(): void
    {
        $buffer = ConnectEnvelope::encodeData('{"a":1}');
        $parser = new EnvelopeParser();
        Assert::same([], $parser->feed(substr($buffer, 0, 6)));
        Assert::true($parser->pendingBytes() > 0);
        $frames = $parser->feed(substr($buffer, 6));
        Assert::same(1, count($frames));
        Assert::same('{"a":1}', $frames[0]['payload']);
        Assert::same(0, $parser->pendingBytes());
    }

    public function test_error_end_frame_payload(): void
    {
        $frame = ConnectEnvelope::encodeEnd(['error' => ['code' => 'permission_denied', 'message' => 'nope']]);
        $parsed = ConnectEnvelope::parseBuffer($frame);
        $error = json_decode($parsed['frames'][0]['payload'], true);
        Assert::same('permission_denied', $error['error']['code']);
    }

    public function test_empty_feed_returns_no_frames(): void
    {
        $parser = new EnvelopeParser();
        Assert::same([], $parser->feed(''));
    }
}
