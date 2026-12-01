<?php

declare(strict_types=1);

namespace Tokuly\Sdk\Tests\Support;

/** Throw to skip a test when the environment cannot provide a requirement. */
final class SkippedTest extends \RuntimeException
{
}
