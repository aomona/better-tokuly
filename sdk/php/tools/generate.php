<?php

declare(strict_types=1);

/**
 * Generates typed PHP message/enum/service-client classes from the
 * compiler-validated Tokuly descriptors.
 *
 * Source of truth (never .proto text):
 *   sdk/ir/api.json        message/enum/service metadata from FileDescriptorSet
 *   sdk/catalog/rpcs.json  service/RPC index (cross-checked against the IR)
 *
 * Usage: php tools/generate.php   (run from sdk/php/)
 *
 * Output (all files carry the descriptor SHA they were generated from):
 *   src/Generated/<Domain>/<Version>/*.php  message + enum value objects
 *   src/Client/<Domain>/<Version>/*Client.php typed service clients
 *   src/Generated/ServiceMap.php             service name => client class
 *   src/Generated/ServiceAccessors.php        TokulyClient convenience methods
 *   src/Generated/DescriptorInfo.php         counts + descriptor SHA
 */

const GENERATOR_VERSION = '1.0.0';

function fail(string $message): never
{
    fwrite(STDERR, "generate: {$message}\n");
    exit(1);
}

function repoPath(string $relative): string
{
    return dirname(__DIR__) . '/' . $relative;
}

function readJson(string $path): mixed
{
    if (!is_file($path)) {
        fail("missing input file: {$path}");
    }
    try {
        return json_decode((string) file_get_contents($path), true, 512, \JSON_THROW_ON_ERROR);
    } catch (\JsonException $e) {
        fail("invalid JSON in {$path}: " . $e->getMessage());
    }
}

function pascal(string $segment): string
{
    return ucfirst($segment);
}

/** tokuly.identity.v1 => [Identity, V1] */
function namespaceSegments(string $package): array
{
    $parts = explode('.', $package);
    if ($parts[0] === 'tokuly') {
        array_shift($parts);
    }
    return array_map('pascal', $parts);
}

function messageNamespace(string $fullName): string
{
    $package = substr($fullName, 0, strrpos($fullName, '.'));
    return 'Tokuly\\Sdk\\Generated\\' . implode('\\', namespaceSegments($package));
}

function clientNamespace(string $package): string
{
    return 'Tokuly\\Sdk\\Client\\' . implode('\\', namespaceSegments($package));
}

/** @return array{dir: string, namespace: string} */
function outputLocation(string $kind, string $package, string $class): array
{
    $segments = namespaceSegments($package);
    if ($kind === 'message') {
        $dir = dirname(__DIR__) . '/src/Generated/' . implode('/', $segments);
        $namespace = 'Tokuly\\Sdk\\Generated\\' . implode('\\', $segments);
    } else {
        $dir = dirname(__DIR__) . '/src/Client/' . implode('/', $segments);
        $namespace = 'Tokuly\\Sdk\\Client\\' . implode('\\', $segments);
    }
    return ['dir' => $dir, 'namespace' => $namespace];
}

function headerComment(string $sha): string
{
    return "// Generated from Tokuly protobuf descriptors (sha256: {$sha}, generator v" . GENERATOR_VERSION . '). DO NOT EDIT.'
        . "\n// Regenerate with: php tools/generate.php";
}

/** @param array<string,string> $uses shortName => FQCN */
function renderUses(array $uses): string
{
    if ($uses === []) {
        return '';
    }
    ksort($uses);
    $out = '';
    foreach ($uses as $fqcn) {
        $out .= "use {$fqcn};\n";
    }
    return $out . "\n";
}

function main(): void
{
    $root = dirname(__DIR__);
    $api = readJson($root . '/../ir/api.json');
    $catalog = readJson($root . '/../catalog/rpcs.json');

    $sha = $api['descriptorSha256'] ?? null;
    if (!is_string($sha) || $sha === '') {
        fail('sdk/ir/api.json has no descriptorSha256');
    }
    if (($catalog['descriptorSha256'] ?? null) !== $sha) {
        fail('descriptor SHA mismatch between sdk/ir/api.json and sdk/catalog/rpcs.json');
    }

    $messages = $api['messages'];
    $enums = $api['enums'];
    $services = $api['services'];
    ksort($messages);
    ksort($enums);
    ksort($services);

    $serviceCount = count($services);
    $methodCount = 0;
    foreach ($services as $service) {
        $methodCount += count($service['methods']);
    }
    if ($serviceCount !== (int) ($catalog['serviceCount'] ?? -1) || $methodCount !== (int) ($catalog['methodCount'] ?? -1)) {
        fail('IR/catalog count drift: ir=' . $serviceCount . '/' . $methodCount
            . ' catalog=' . ($catalog['serviceCount'] ?? '?') . '/' . ($catalog['methodCount'] ?? '?'));
    }

    // FQN => [class, namespace, package] for every generated message/enum.
    $classIndex = [];
    foreach ($messages as $fullName => $message) {
        if (($message['mapEntry'] ?? false) === true) {
            continue; // map entries are represented as PHP arrays on the parent
        }
        $package = substr($fullName, 0, strrpos($fullName, '.'));
        $ns = 'Tokuly\\Sdk\\Generated\\' . implode('\\', namespaceSegments($package));
        $classIndex[$fullName] = ['kind' => 'message', 'class' => $message['name'], 'namespace' => $ns, 'package' => $package];
    }
    foreach ($enums as $fullName => $enum) {
        $package = substr($fullName, 0, strrpos($fullName, '.'));
        $ns = 'Tokuly\\Sdk\\Generated\\' . implode('\\', namespaceSegments($package));
        $classIndex[$fullName] = ['kind' => 'enum', 'class' => $enum['name'], 'namespace' => $ns, 'package' => $package];
    }

    $refExpr = function (string $typeName, string $currentNs) use ($classIndex): array {
        // Returns [phpExpr, imports]
        if ($typeName === 'google.protobuf.Timestamp') {
            return ["'timestamp'", []];
        }
        if (!isset($classIndex[$typeName])) {
            fail('unknown type reference: ' . $typeName);
        }
        $target = $classIndex[$typeName];
        $short = $target['class'];
        if ($target['namespace'] === $currentNs) {
            $kind = $target['kind'];
            return ["['{$kind}', {$short}::class]", []];
        }
        $kind = $target['kind'];
        $fqcn = $target['namespace'] . '\\' . $short;
        return ["['{$kind}', \\{$fqcn}::class]", []];
    };

    $messageFiles = 0;
    $enumFiles = 0;

    foreach ($messages as $fullName => $message) {
        if (($message['mapEntry'] ?? false) === true) {
            continue;
        }
        $package = substr($fullName, 0, strrpos($fullName, '.'));
        $loc = outputLocation('message', $package, $message['name']);
        $ns = $loc['namespace'];
        $imports = [];
        $shortUsers = [];
        $props = '';
        $defs = '';
        foreach ($message['fields'] as $field) {
            $kind = $field['kind'];
            $card = $field['cardinality'];
            $isMap = ($field['mapEntry'] ?? false) === true;
            $proto = $field['name'];
            $jsonName = $field['jsonName'];
            $number = (int) $field['number'];

            $refPhp = 'null';
            $docType = null;
            if ($card === 'repeated' && !$isMap) {
                $propType = 'array';
                if ($kind === 'message' && ($field['typeName'] ?? '') === 'google.protobuf.Timestamp') {
                    $docType = 'list<\DateTimeImmutable>';
                    $refPhp = "'timestamp'";
                } elseif ($kind === 'message' || $kind === 'enum') {
                    [$refPhp, $refImports] = $refExpr($field['typeName'], $ns);
                    $imports += $refImports;
                    $docType = $kind === 'message'
                        ? 'list<' . shortRef($field['typeName'], $ns, $classIndex, $shortUsers) . '>'
                        : 'list<string|int>';
                } else {
                    $docType = 'list<' . scalarDoc($kind) . '>';
                }
            } elseif ($isMap) {
                $propType = 'array';
                $entry = $messages[$field['typeName']];
                $keyKind = null;
                $valueKind = null;
                $valueTypeName = null;
                $valueRef = null;
                foreach ($entry['fields'] as $ef) {
                    if ($ef['name'] === 'key') {
                        $keyKind = $ef['kind'];
                    } else {
                        $valueKind = $ef['kind'];
                        $valueTypeName = $ef['typeName'] ?? null;
                        if (($valueKind === 'message' || $valueKind === 'enum') && $valueTypeName !== null) {
                            [$valueRefPhp, $refImports] = $refExpr($valueTypeName, $ns);
                            $imports += $refImports;
                            $valueRef = $valueRefPhp;
                        }
                    }
                }
                if ($valueKind === 'message' && $valueTypeName !== null && $valueTypeName !== 'google.protobuf.Timestamp') {
                    $valueDoc = shortRef($valueTypeName, $ns, $classIndex, $shortUsers);
                } elseif ($valueKind === 'message') {
                    $valueDoc = '\DateTimeImmutable';
                } elseif ($valueKind === 'enum') {
                    $valueDoc = 'string|int';
                } else {
                    $valueDoc = scalarDoc($valueKind ?? 'string');
                }
                $docType = 'array<' . mapKeyDoc($keyKind ?? 'string') . ',' . $valueDoc . '>';
                $refPhp = "['map', '{$keyKind}', '{$valueKind}', " . ($valueRef ?? 'null') . ']';
            } else {
                switch ($kind) {
                    case 'string':
                        $propType = '?string';
                        break;
                    case 'bool':
                        $propType = '?bool';
                        break;
                    case 'int32':
                    case 'uint32':
                        $propType = '?int';
                        break;
                    case 'int64':
                    case 'uint64':
                        $propType = 'string|int|null';
                        break;
                    case 'double':
                        $propType = '?float';
                        break;
                    case 'bytes':
                        $propType = '?string';
                        break;
                    case 'enum':
                        $propType = 'string|int|null';
                        [$refPhp, $refImports] = $refExpr($field['typeName'], $ns);
                        $imports += $refImports;
                        $docType = 'string|int|null ' . shortRef($field['typeName'], $ns, $classIndex, $shortUsers) . ' name';
                        break;
                    case 'message':
                        if (($field['typeName'] ?? '') === 'google.protobuf.Timestamp') {
                            $propType = '?\DateTimeImmutable';
                            $refPhp = "'timestamp'";
                        } else {
                            [$refPhp, $refImports] = $refExpr($field['typeName'], $ns);
                            $imports += $refImports;
                            $short = shortRef($field['typeName'], $ns, $classIndex, $shortUsers);
                            $propType = '?' . $short;
                        }
                        break;
                    default:
                        fail('unknown field kind: ' . $kind);
                }
            }

            $default = ($card === 'repeated') ? ' = []' : ' = null';
            $doc = $docType !== null ? "    /** @var {$docType} */\n" : '';
            $props .= "{$doc}    public {$propType} \${$proto}{$default};\n";
            $defs .= "        ['{$proto}', '{$jsonName}', {$number}, '{$kind}', '{$card}', {$refPhp}],\n";
        }

        // Resolve short-name imports; any ambiguity fails loudly below.
        $uses = [];
        foreach ($shortUsers as $short => $fqcnList) {
            $unique = array_unique($fqcnList);
            if (count($unique) === 1 && $unique[0] !== $ns . '\\' . $short) {
                $uses[$short] = $unique[0];
            }
        }
        if (isset($shortUsers[$message['name']])) {
            fail('type reference collides with own class name ' . $message['name'] . ' in namespace ' . $ns);
        }
        [$props, $defs] = qualifyAmbiguous($props, $defs, $shortUsers, $ns, $classIndex);

        $code = "<?php\n\ndeclare(strict_types=1);\n\nnamespace {$ns};\n\n"
            . headerComment($sha) . "\n\n"
            . renderUses($uses)
            . ($message['name'] === 'Message'
                ? "use Tokuly\\Sdk\\Message as MessageBase;\n\n"
                : "use Tokuly\\Sdk\\Message;\n\n")
            . "/**\n * Generated value object for `{$fullName}`.\n *\n * Properties use proto (snake_case) names; {@see toArray()} emits\n * canonical protoJSON with lowerCamelCase keys.\n */\n"
            . "final class {$message['name']} extends " . ($message['name'] === 'Message' ? 'MessageBase' : 'Message') . "\n{\n"
            . "    public const FULL_NAME = '{$fullName}';\n"
            . ($props !== '' ? "\n" . rtrim($props, "\n") . "\n\n" : "\n")
            . "    /** @return list<array{0:string,1:string,2:int,3:string,4:string,5:mixed}> */\n"
            . "    protected static function fieldDefs(): array\n    {\n        return [\n"
            . $defs
            . "        ];\n    }\n}\n";
        writeFile($loc['dir'] . '/' . $message['name'] . '.php', $code);
        $messageFiles++;
    }

    foreach ($enums as $fullName => $enum) {
        $package = substr($fullName, 0, strrpos($fullName, '.'));
        $loc = outputLocation('message', $package, $enum['name']);
        $consts = '';
        $pairs = '';
        foreach ($enum['values'] as $value) {
            $consts .= "    public const {$value['name']} = {$value['number']};\n";
            $pairs .= "        '{$value['name']}' => {$value['number']},\n";
        }
        $code = "<?php\n\ndeclare(strict_types=1);\n\nnamespace {$loc['namespace']};\n\n"
            . headerComment($sha) . "\n\n"
            . "/**\n * Generated constants for enum `{$fullName}`.\n *\n * Properties holding this enum accept the name (protoJSON string form)\n * or the number; unknown numbers pass through untouched.\n */\n"
            . "final class {$enum['name']}\n{\n"
            . $consts
            . "\n    /** @var array<string,int> */\n"
            . "    public const VALUES = [\n"
            . $pairs
            . "    ];\n\n"
            . "    private function __construct()\n    {\n    }\n\n"
            . "    public static function nameFor(int \$number): ?string\n    {\n"
            . "        \$name = array_search(\$number, self::VALUES, true);\n"
            . "        return \$name === false ? null : (string) \$name;\n    }\n\n"
            . "    public static function valueFor(string \$name): ?int\n    {\n"
            . "        return self::VALUES[\$name] ?? null;\n    }\n}\n";
        writeFile($loc['dir'] . '/' . $enum['name'] . '.php', $code);
        $enumFiles++;
    }

    // ---- service clients -------------------------------------------------
    $clientFiles = 0;
    $serviceMap = [];
    $accessors = [];
    $usedAccessors = [];
    foreach ($services as $fullName => $service) {
        $package = $service['package'];
        $loc = outputLocation('client', $package, $service['name']);
        $ns = $loc['namespace'];
        $clientClass = $service['name'] . 'Client';
        $serviceMap[$fullName] = $ns . '\\' . $clientClass;

        $imports = [];
        $shortUsers = [];
        $methodsCode = '';
        $methodsMeta = '';
        foreach ($service['methods'] as $method) {
            $reqFull = $method['requestType'];
            $respFull = $method['responseType'];
            $reqShort = shortRef($reqFull, $ns, $classIndex, $shortUsers);
            $respShort = shortRef($respFull, $ns, $classIndex, $shortUsers);
            $kind = $method['kind'];
            $camel = $method['camelName'];
            if ($kind === 'server_streaming') {
                $methodsCode .= "    /**\n"
                    . "     * @param {$reqShort}|array<string,mixed> \$request\n"
                    . "     * @param array<string,string> \$headers\n"
                    . "     * @return iterable<{$respShort}>\n"
                    . "     */\n"
                    . "    public function {$camel}({$reqShort}|array \$request, array \$headers = []): iterable\n"
                    . "    {\n"
                    . "        yield from \$this->callServerStreaming('{$method['name']}', \$request, {$reqShort}::class, {$respShort}::class, \$headers);\n"
                    . "    }\n\n";
            } else {
                $methodsCode .= "    /**\n"
                    . "     * @param {$reqShort}|array<string,mixed> \$request\n"
                    . "     * @param array<string,string> \$headers\n"
                    . "     */\n"
                    . "    public function {$camel}({$reqShort}|array \$request, array \$headers = []): {$respShort}\n"
                    . "    {\n"
                    . "        return \$this->callUnary('{$method['name']}', \$request, {$reqShort}::class, {$respShort}::class, \$headers);\n"
                    . "    }\n\n";
            }
            $methodsMeta .= "        '{$method['name']}' => ['kind' => '{$kind}', 'path' => '{$method['path']}', 'request' => {$reqShort}::class, 'response' => {$respShort}::class],\n";
        }

        $uses = [];
        foreach ($shortUsers as $short => $fqcnList) {
            $unique = array_unique($fqcnList);
            if (count($unique) === 1 && $unique[0] !== $ns . '\\' . $short) {
                $uses[$short] = $unique[0];
            }
        }
        if (isset($shortUsers[$clientClass])) {
            fail('type reference collides with own class name ' . $clientClass . ' in namespace ' . $ns);
        }
        [$methodsCode, $methodsMeta] = qualifyAmbiguous($methodsCode, $methodsMeta, $shortUsers, $ns, $classIndex);

        $code = "<?php\n\ndeclare(strict_types=1);\n\nnamespace {$ns};\n\n"
            . headerComment($sha) . "\n\n"
            . renderUses($uses)
            . "use Tokuly\\Sdk\\Client\\ServiceClient;\n\n"
            . "/**\n * Typed client for service `{$fullName}`.\n */\n"
            . "final class {$clientClass} extends ServiceClient\n{\n"
            . "    public const SERVICE_NAME = '{$fullName}';\n\n"
            . "    /** @var array<string, array{kind: string, path: string, request: class-string<\Tokuly\Sdk\Message>, response: class-string<\Tokuly\Sdk\Message>}> */\n"
            . "    public const METHODS = [\n"
            . $methodsMeta
            . "    ];\n\n"
            . rtrim($methodsCode, "\n") . "\n}\n";
        writeFile($loc['dir'] . '/' . $clientClass . '.php', $code);
        $clientFiles++;

        $base = lcfirst($service['name']);
        $accessor = $base;
        if (isset($usedAccessors[$accessor])) {
            $domain = strtolower($service['domain']);
            $accessor = $domain . ucfirst($base);
        }
        $suffix = 2;
        while (isset($usedAccessors[$accessor])) {
            $accessor = $base . $suffix;
            $suffix++;
        }
        $usedAccessors[$accessor] = $fullName;
        $accessors[$accessor] = ['service' => $fullName, 'class' => $ns . '\\' . $clientClass, 'method' => $accessor];
    }
    ksort($accessors);

    $mapCode = "<?php\n\ndeclare(strict_types=1);\n\nnamespace Tokuly\\Sdk\\Generated;\n\n"
        . headerComment($sha) . "\n\n"
        . "use Tokuly\\Sdk\\Client\\ServiceClient;\n\n"
        . "/**\n * Maps fully-qualified service names to generated client classes.\n */\n"
        . "final class ServiceMap\n{\n"
        . "    /** @return array<string, class-string<ServiceClient>> */\n"
        . "    public static function clients(): array\n    {\n        return [\n";
    foreach ($serviceMap as $fullName => $class) {
        $mapCode .= "            '{$fullName}' => \\{$class}::class,\n";
    }
    $mapCode .= "        ];\n    }\n}\n";
    writeFile($root . '/src/Generated/ServiceMap.php', $mapCode);

    $traitUses = '';
    $traitMethods = '';
    $seen = [];
    foreach ($accessors as $accessor) {
        $class = $accessor['class'];
        $short = substr($class, strrpos($class, '\\') + 1);
        if (isset($seen[$short])) {
            $ref = '\\' . $class;
            $shortDoc = '\\' . $class;
        } else {
            $seen[$short] = true;
            $ref = $short;
            $shortDoc = $short;
            $traitUses .= "use {$class};\n";
        }
        $traitMethods .= "    /** Typed client for `{$accessor['service']}`. */\n"
            . "    public function {$accessor['method']}(): {$ref}\n"
            . "    {\n"
            . "        /** @var {$shortDoc} \$client */\n"
            . "        \$client = \$this->service('{$accessor['service']}');\n"
            . "        return \$client;\n"
            . "    }\n\n";
    }
    $traitCode = "<?php\n\ndeclare(strict_types=1);\n\nnamespace Tokuly\\Sdk\\Generated;\n\n"
        . headerComment($sha) . "\n\n"
        . $traitUses . "\n"
        . "/**\n * Convenience accessors for all {$serviceCount} services, mixed into {@see \\Tokuly\\Sdk\\TokulyClient}.\n */\n"
        . "trait ServiceAccessors\n{\n"
        . rtrim($traitMethods, "\n") . "\n}\n";
    writeFile($root . '/src/Generated/ServiceAccessors.php', $traitCode);

    $infoCode = "<?php\n\ndeclare(strict_types=1);\n\nnamespace Tokuly\\Sdk\\Generated;\n\n"
        . headerComment($sha) . "\n\n"
        . "/**\n * Descriptor revision this SDK was generated from.\n */\n"
        . "final class DescriptorInfo\n{\n"
        . "    public const DESCRIPTOR_SHA256 = '{$sha}';\n"
        . "    public const SERVICE_COUNT = {$serviceCount};\n"
        . "    public const METHOD_COUNT = {$methodCount};\n"
        . "    public const MESSAGE_COUNT = " . count($messages) . ";\n"
        . "    public const ENUM_COUNT = " . count($enums) . ";\n"
        . "    public const GENERATOR_VERSION = '" . GENERATOR_VERSION . "';\n"
        . "}\n";
    writeFile($root . '/src/Generated/DescriptorInfo.php', $infoCode);

    echo "descriptor sha256: {$sha}\n";
    echo "services: {$serviceCount}, methods: {$methodCount}\n";
    echo "messages: " . count($messages) . " (classes: {$messageFiles}), enums: " . count($enums) . " (classes: {$enumFiles})\n";
    echo "service clients: {$clientFiles}\n";
    echo "done.\n";
}

function scalarDoc(string $kind): string
{
    return match ($kind) {
        'string' => 'string',
        'bool' => 'bool',
        'int32', 'uint32' => 'int',
        'int64', 'uint64' => 'string|int',
        'double' => 'float',
        'bytes' => 'string',
        default => 'mixed',
    };
}

function mapKeyDoc(string $kind): string
{
    return match ($kind) {
        'string' => 'string',
        'bool' => 'bool',
        default => 'int|string',
    };
}

/**
 * Short class name for a type reference, recording cross-namespace uses.
 *
 * @param array<string,list<string>> $shortUsers
 */
function shortRef(string $typeName, string $currentNs, array $classIndex, array &$shortUsers): string
{
    if ($typeName === 'google.protobuf.Timestamp') {
        return '\DateTimeImmutable';
    }
    if ($typeName === '' || !isset($classIndex[$typeName])) {
        fail('unknown type reference: ' . $typeName);
    }
    $target = $classIndex[$typeName];
    if ($target['namespace'] === $currentNs) {
        return $target['class'];
    }
    $fqcn = $target['namespace'] . '\\' . $target['class'];
    $shortUsers[$target['class']][] = $fqcn;
    return $target['class'];
}

/**
 * Rewrite ambiguous short references (same short name, different FQCNs) to FQCNs.
 *
 * @param array<string,list<string>> $shortUsers
 * @return array{0:string,1:string}
 */
function qualifyAmbiguous(string $codeA, string $codeB, array $shortUsers, string $currentNs, array $classIndex): array
{
    foreach ($shortUsers as $short => $fqcnList) {
        $unique = array_unique($fqcnList);
        if (count($unique) <= 1) {
            continue;
        }
        // Ambiguous: qualify every occurrence. Determine the right FQCN per occurrence
        // is not possible textually, so fail loudly instead of emitting wrong code.
        fail("ambiguous short class name {$short} in namespace {$currentNs}: " . implode(', ', $unique));
    }
    return [$codeA, $codeB];
}

function writeFile(string $path, string $content): void
{
    $dir = dirname($path);
    if (!is_dir($dir) && !mkdir($dir, 0777, true) && !is_dir($dir)) {
        fail('cannot create directory: ' . $dir);
    }
    $existing = is_file($path) ? file_get_contents($path) : null;
    if ($existing === $content) {
        return;
    }
    if (file_put_contents($path, $content) === false) {
        fail('cannot write file: ' . $path);
    }
}

main();
