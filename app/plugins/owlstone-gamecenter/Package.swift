// swift-tools-version: 5.9
// Lokal Capacitor-plugin för Game Center (Owlstone Blocks 1.0 bygge 2). Paketnamnet och produkten måste heta
// OwlstoneGamecenter: det är namnet som cap sync räknar fram ur npm-namnet owlstone-gamecenter
// (CapApp-SPM/Package.swift) och som ios-linux/mall/Package.swift använder.
import PackageDescription

let package = Package(
    name: "OwlstoneGamecenter",
    platforms: [.iOS(.v15)],
    products: [
        .library(
            name: "OwlstoneGamecenter",
            targets: ["GameCenterPlugin"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", from: "8.0.0")
    ],
    targets: [
        .target(
            name: "GameCenterPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm")
            ],
            path: "ios/Sources/GameCenterPlugin",
            linkerSettings: [.linkedFramework("GameKit")])
    ]
)
