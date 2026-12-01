<?php

declare(strict_types=1);

/**
 * Minimal dependency-free test runner: executes every `test*` method on
 * every `*Test` class and reports failures with an exit code.
 *
 * Usage: php tests/run.php [--filter <substring>]
 */

require __DIR__ . '/bootstrap.php';

use Tokuly\Sdk\Tests\Support\AssertionFailed;
use Tokuly\Sdk\Tests\Support\SkippedTest;

// Generated code is not committed (see README.md): it must be built from
// sdk/ir + sdk/catalog first. Fail fast with the fix instead of a confusing
// "class not found".
if (!is_file(__DIR__ . '/../src/Generated/DescriptorInfo.php')) {
    fwrite(STDERR, "Generated code is missing. Run: php tools/generate.php   (from sdk/php/)\n");
    exit(2);
}

$testDir = __DIR__;
$filter = null;
foreach ($argv as $i => $arg) {
    if ($arg === '--filter' && isset($argv[$i + 1])) {
        $filter = $argv[$i + 1];
    }
}

$files = glob($testDir . '/*Test.php');
sort($files);
foreach ($files as $file) {
    require_once $file;
}

$declaredBefore = get_declared_classes();
require_once $testDir . '/Support/Assert.php';
require_once $testDir . '/Support/MockHttpHandler.php';

$testClasses = array_filter(
    get_declared_classes(),
    fn(string $class): bool => str_ends_with($class, 'Test')
        && str_starts_with($class, 'Tokuly\\Sdk\\Tests\\')
        && !(new ReflectionClass($class))->isAbstract()
        && $class !== 'Tokuly\\Sdk\\Tests\\Support\\Assert'
        && !str_starts_with($class, 'Tokuly\\Sdk\\Tests\\Support\\')
);

sort($testClasses);

$pass = 0;
$fail = 0;
$skipped = 0;
$failures = [];
$assertStart = \Tokuly\Sdk\Tests\Support\Assert::$count;

foreach ($testClasses as $class) {
    $reflection = new ReflectionClass($class);
    $methods = array_filter(
        $reflection->getMethods(ReflectionMethod::IS_PUBLIC),
        fn(ReflectionMethod $m): bool => str_starts_with($m->getName(), 'test')
    );
    usort($methods, fn(ReflectionMethod $a, ReflectionMethod $b): int => strcmp($a->getName(), $b->getName()));
    foreach ($methods as $method) {
        $label = $class . '::' . $method->getName();
        if ($filter !== null && !str_contains($label, $filter)) {
            continue;
        }
        try {
            $instance = $reflection->newInstance();
            $instance->{$method->getName()}();
            $pass++;
            echo "ok - {$label}\n";
        } catch (SkippedTest $e) {
            $skipped++;
            echo "skip - {$label}\n  {$e->getMessage()}\n";
        } catch (AssertionFailed $e) {
            $fail++;
            $failures[] = [$label, $e->getMessage()];
            echo "FAIL - {$label}\n  {$e->getMessage()}\n";
        } catch (\Throwable $e) {
            $fail++;
            $failures[] = [$label, $e::class . ': ' . $e->getMessage() . "\n" . $e->getTraceAsString()];
            echo "ERROR - {$label}\n  " . $e::class . ': ' . $e->getMessage() . "\n";
        }
    }
}

$assertions = \Tokuly\Sdk\Tests\Support\Assert::$count - $assertStart;
echo "\n{$pass} passed, {$fail} failed, {$skipped} skipped, {$assertions} assertions\n";
exit($fail === 0 ? 0 : 1);
