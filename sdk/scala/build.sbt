ThisBuild / organization := "com.tokuly"
ThisBuild / version := "0.1.0"
ThisBuild / scalaVersion := "2.13.16"
ThisBuild / scalacOptions ++= Seq("-deprecation", "-feature", "-unchecked", "-Xlint")

lazy val root = (project in file("."))
  .settings(
    name := "tokuly-scala-sdk",
    description := "Scala SDK for the Tokuly API (Connect RPC, descriptor-driven dynamic protobuf client)",
    Test / fork := false,
    Test / parallelExecution := false,
    libraryDependencies ++= Seq(
      "com.google.protobuf" % "protobuf-java" % "3.25.5",
      "com.google.protobuf" % "protobuf-java-util" % "3.25.5",
      // Explicit (also a transitive dep of protobuf-java-util): used for
      // Connect error payloads and protoJSON tree comparisons in tests.
      "com.google.code.gson" % "gson" % "2.10.1",
      "org.scalameta" %% "munit" % "1.0.2" % Test
    )
  )

// Minimal runnable example (offline: talks to an in-process mock server).
lazy val examples = (project in file("examples"))
  .dependsOn(root)
  .settings(
    name := "tokuly-scala-sdk-examples",
    publish / skip := true
  )
