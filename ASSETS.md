# Visual assets

The desktop, Explorer and application icons use the Windows-style icon archives supplied by the portfolio owner.

## High-resolution Windows flag

`public/icons/win7/windows-logo-hd.svg` contains the flag artwork from [Microsoft Windows 2009.svg](https://commons.wikimedia.org/wiki/File:Microsoft_Windows_2009.svg), by Niral Bhatt, released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The adjoining wordmark was removed and the SVG viewport cropped to the flag. The vector gradients are retained; no low-resolution bitmap was enlarged. The Windows name and logo are Microsoft trademarks. This portfolio is an independent desktop simulation, not a Microsoft product.

## Extra shell icons

`recycle-*.png`, `games.png`, `textfile.png`, `lock.png`, `info.png`, `warning.png`, `error.png`, `help.png`, `users.png`, `monitor.png`, `control-panel.png`, `internet.png`, `window.png`, `search.png`, `sample-pictures.png`, `paint.png`, `blank-file.png` and `folder-*.png` were converted to 128 px PNGs from the owner-supplied archive in `work/reference-assets/original-icons`. `minesweeper.svg` is an original drawing made for this project.

Boot-screen spark animation and power-screen layouts are CSS; no startup sound or OS power APIs are used.

## Desktop background

`src/assets/wallpapers/img0.jpg` is the Windows 7 beta-era desktop illustration by **Britt Hansing** ([B. HANSING Design](https://www.hansingdesign.com/windows7)), created for Microsoft's Windows 7 release. All rights remain with the artist and Microsoft; it is used here with credit for a non-commercial portfolio. If the file is removed, the "Windows 7" theme falls back to a CSS approximation drawn around the CC0 flag above.

## Aero glass

Window frames, the taskbar and the Start menu run the backdrop through an SVG colour matrix (`src/components/AeroGlass.tsx`) that reproduces the Windows 7 DWM colorization formula (blur 49 %, colour × luminance 43 %, colour 8 % for "Sky"). Frame, caption-button and taskbar metrics were measured from the 1:1 Windows 7 screenshots in Microsoft's Windows UX Guide. Chromium browsers get the exact matrix; other browsers fall back to a CSS approximation.
