//! Tokuly Zig SDK build: static library, tests, and examples.
const std = @import("std");

pub fn build(b: *std.Build) void {
    const target = b.standardTargetOptions(.{});
    const optimize = b.standardOptimizeOption(.{});

    const tokuly_mod = b.addModule("tokuly", .{
        .root_source_file = b.path("src/tokuly.zig"),
        .target = target,
        .optimize = optimize,
    });

    const lib = b.addLibrary(.{
        .name = "tokuly",
        .root_module = tokuly_mod,
    });
    b.installArtifact(lib);

    const unit_tests = b.addTest(.{ .root_module = tokuly_mod });
    const run_tests = b.addRunArtifact(unit_tests);
    const test_step = b.step("test", "Run unit and contract tests (local mock server, no credentials)");
    test_step.dependOn(&run_tests.step);

    const example_mod = b.createModule(.{
        .root_source_file = b.path("examples/basic.zig"),
        .target = target,
        .optimize = optimize,
    });
    example_mod.addImport("tokuly", tokuly_mod);
    const example = b.addExecutable(.{
        .name = "basic",
        .root_module = example_mod,
    });
    const run_example = b.addRunArtifact(example);
    if (b.args) |args| run_example.addArgs(args);
    b.step("run-basic", "Build and run the basic example").dependOn(&run_example.step);
    b.step("example", "Build the basic example").dependOn(&b.addInstallArtifact(example, .{}).step);
}
