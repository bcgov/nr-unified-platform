# @bcgov/srs-platform-nav

## 0.1.0

### Minor Changes

- 26a2cca: First release, following the Figma "SRS Platform (New)" design: `PlatformLayout` and `PlatformHeader` (top bar with utilities; a second row with each SRS app followed by its links, the same in every app, such as "Site Registry | SR Approvals | Applications | Manage | Billing | My Work"; a small-screen menu), `ProgramRail` (program switcher), `UserMenu` (avatar with Log in / Log out), built-in `PlatformIcon` set, and `resolvePlatformNav` with the CATS and SITE nav config and a `showPlatformNav` flag.
- a8605c1: Show the program rail in the SRS apps. `resolvePlatformNav` now returns `programs` and `currentProgram`: Site Remediation Services (current, linking to the current app), then IPM, ORI and HAZ, disabled until they exist. `ProgramLink` gets `disabled`: shown muted, not a link. The program icons ship with the package.

### Patch Changes

- fa1ee88: Show a divider between every item in the apps row, including between an app's own links.
- 0f4f8c3: The header spans the full width of the window, with left and right padding as wide as the program rail (60 px; 24 px below 1024 px, so the second row fits, and 1 rem on small screens, where there is no rail). `--srs-pnav-content-width` now defaults to `none`; set it (for example to `1116px`) to centre the header content again. On tablets (768–1023 px) the title wraps onto two lines where it does not fit, instead of being cut off.
