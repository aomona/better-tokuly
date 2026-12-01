<?php

declare(strict_types=1);

/**
 * Test bootstrap: uses Composer's autoloader when the package was installed
 * with `composer install`, otherwise registers an equivalent PSR-4 autoloader
 * for `Tokuly\Sdk\` (the SDK has no runtime dependencies, so tests run with
 * plain PHP and no network access).
 */

$vendorAutoload = __DIR__ . '/../vendor/autoload.php';
if (is_file($vendorAutoload)) {
    require $vendorAutoload;
} else {
    spl_autoload_register(static function (string $class): void {
        $prefix = 'Tokuly\\Sdk\\';
        if (!str_starts_with($class, $prefix)) {
            return;
        }
        $relative = str_replace('\\', '/', substr($class, strlen($prefix)));
        foreach ([__DIR__ . '/../src/' . $relative . '.php', __DIR__ . '/Support/' . $relative . '.php'] as $file) {
            if (is_file($file)) {
                require $file;
                return;
            }
        }
    });
    require_once __DIR__ . '/Support/Assert.php';
    require_once __DIR__ . '/Support/MockHttpHandler.php';
}
