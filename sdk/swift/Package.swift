// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "Tokuly",
    platforms: [
        .macOS(.v13),
        .iOS(.v16),
    ],
    products: [
        .library(name: "Tokuly", targets: ["Tokuly"]),
    ],
    targets: [
        .target(
            name: "Tokuly",
            path: "Sources/Tokuly"
        ),
        .executableTarget(
            name: "HelloTokuly",
            dependencies: ["Tokuly"],
            path: "Examples/HelloTokuly"
        ),
        .testTarget(
            name: "TokulyTests",
            dependencies: ["Tokuly"],
            path: "Tests/TokulyTests"
        ),
    ]
)
