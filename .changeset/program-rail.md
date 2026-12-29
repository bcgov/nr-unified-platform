---
'@bcgov/srs-platform-nav': minor
---

Show the program rail in the SRS apps. `resolvePlatformNav` now returns `programs` and `currentProgram`: Site Remediation Services (current, linking to the current app), then IPM, ORI and HAZ, disabled until they exist. `ProgramLink` gets `disabled`: shown muted, not a link. The program icons ship with the package.
