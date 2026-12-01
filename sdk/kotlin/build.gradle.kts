plugins {
    kotlin("jvm") version "2.1.20"
}

group = "dev.tokuly"
version = "0.1.0"

repositories {
    mavenCentral()
}

val protobufVersion = "4.29.3"
val coroutinesVersion = "1.10.1"

dependencies {
    implementation("com.google.protobuf:protobuf-java:$protobufVersion")
    implementation("com.google.protobuf:protobuf-java-util:$protobufVersion")
    implementation("com.google.code.gson:gson:2.11.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core-jvm:$coroutinesVersion")
    testImplementation("org.junit.jupiter:junit-jupiter:5.11.0")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

val protocVersion = "29.3"
val genProtoDir = layout.buildDirectory.dir("gen-proto")
val genKotlinDir = layout.buildDirectory.dir("gen-kotlin")

// Generates protobuf-Java sources from the compiler-validated descriptor set
// (sdk/ir/descriptors.bin), never by parsing .proto text.
tasks.register<Exec>("generateProto") {
    description = "Generates protobuf Java sources from sdk/ir/descriptors.bin (pinned protoc)."
    commandLine(
        "bash", rootDir.resolve("scripts/generate-proto.sh").toString(),
    )
    environment("PROTO_OUT", genProtoDir.get().asFile.absolutePath)
}

// Generates typed Kotlin service clients from sdk/catalog/rpcs.json into
// build/gen-kotlin (gitignored, never committed).
tasks.register<Exec>("generateServices") {
    description = "Generates typed Kotlin service clients from sdk/catalog/rpcs.json."
    dependsOn("generateProto")
    commandLine(
        "python3", rootDir.resolve("scripts/generate-services.py").toString(),
        "--proto-out", genProtoDir.get().asFile.absolutePath,
        "--out", genKotlinDir.get().asFile.absolutePath,
    )
}

sourceSets {
    main {
        kotlin.srcDir(rootDir.resolve("src/main/kotlin"))
        kotlin.srcDir(genKotlinDir)
        java.srcDir(genProtoDir)
    }
    test {
        kotlin.srcDir(rootDir.resolve("src/test/kotlin"))
    }
}

// The build always generates before compiling, so committed sources are only
// the hand-written runtime plus the generator (see README "Generated code").
tasks.named("compileKotlin") {
    dependsOn("generateServices")
}

tasks.named<Test>("test") {
    useJUnitPlatform()
    // Contract tests spin up an in-process mock by default; point at a live
    // reference mock (scripts/run-contract-node.sh) to cross-check instead.
    // systemProperty("TOKULY_CONTRACT_URL", System.getenv("TOKULY_CONTRACT_URL") ?: "")
    jvmArgs("--add-opens=java.base/java.nio=ALL-UNNAMED")
}

tasks.named<JavaCompile>("compileJava") {
    options.compilerArgs.add("-nowarn")
}

kotlin {
    jvmToolchain(17)
}
