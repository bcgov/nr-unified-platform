---
'@bcgov/srs-platform-nav': patch
---

The header spans the full width of the window, with left and right padding as wide as the program rail (60 px; 24 px below 1024 px, so the second row fits, and 1 rem on small screens, where there is no rail). `--srs-pnav-content-width` now defaults to `none`; set it (for example to `1116px`) to centre the header content again. On tablets (768–1023 px) the title wraps onto two lines where it does not fit, instead of being cut off.
