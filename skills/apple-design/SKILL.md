---
name: apple-design
description: Design rules for whatever a project shows on a screen, a Windows program, a site, a window inside another program, taken from Apple's Human Interface Guidelines and translated to the platform it lives on. Use before the first mockup of anything visible that is new, redesigned or reworked, and when their look, layout, colours, fonts, icons, motion or wording is planned, changed or reviewed. Not for code that nobody sees, nor for a project without a visible interface.
---

# Design after Apple, on its own platform

A good result: one sees at once what matters, can read and hit it, and it feels like a part of the place it lives in. From Apple come the reasons, not the looks: no imitation of
Liquid Glass or macOS. "Program" below is a program on Windows with a window of its own, "site" is whatever runs in a browser.

## What wins

1. What the user chose, in this project: drawings, a style guide, earlier decisions. These are no findings. (In TrueStart: dark acrylic in both Windows themes, hot buttons without the accent colour, no glass style.)
2. The platform wins over Apple: Windows for a program, the host for a window inside another program (the Unity editor has its own controls, fonts and themes; read its documentation, the Windows numbers below do not apply there). Example from TrueStart: Apple keeps controls
   away from the bottom of a window, a Start menu stands at the bottom of the screen.
3. Speed before decoration. Whatever may cost time before the first frame is measured before and after. (In TrueStart the first frame of the panel stays within 50 ms.)
4. On a site, which people also open on phones and Macs, Apple's rules and the web's standards apply directly.

Sizes: `px` here is a CSS pixel or a pixel at 96 DPI. Apple counts in points; we take its control sizes one to one as `px` (our reading). For text on the site 1 pt = 1.333 px ([WCAG]).

## Accessibility ([Apple][a11y])

- **Contrast** of text to its background: at least 4.5:1. From 18 pt (24 px), or bold, 3:1 is enough. WCAG allows that for bold only from 14 pt (about 18.5 px), so smaller bold
  text gets 4.5:1 here. Calculate it from the colours, in every state: resting, hot, selected, dimmed.
- **Never by colour alone.** A state or a meaning also has a word, a shape or an icon.
- **Controls** for the mouse: 28x28 px, never under 20x20. For fingers: 44x44, never under 28x28 on the site; about 40x40 in a program ([Windows][touch]). The space between them
  counts as much as their size. A link inside a sentence is text, not a control (our reading).
- **Everything works from the keyboard**, and one sees where the focus is. Whatever has no visible text has a name for a screen reader.
- **Nothing important disappears by itself** on a timer.

## Colour ([Apple][color]) and dark mode ([Apple][dark])

- One colour has one meaning. If the accent marks what can be clicked, plain text does not wear it.
- Colours are named by their role and defined once, not scattered as numbers. System colours are asked from the system, not copied.
- A site follows the system's light or dark setting. (TrueStart's has no switch of its own.) Dark is not light inverted: check both separately. For small text in our own colours aim at 7:1 when choosing them; between
  4.5:1 and 7:1 is no finding.
- A picture with a white background glares on a dark page: darken it a little or show a dark one.

## Typography ([Apple][type])

- One family for everything: the platform's, in a program Segoe UI Variable; on a site the project's own, with the visitor's system font behind it.
- In a program the [Windows sizes][wtype]: 12 px for captions, 14 px for text, 20 px semibold for a subtitle. Nothing under 12 px regular or 14 px semibold; the same floor holds on the site.
- Rank shows through size, weight and colour, with few steps. No thin weights. Semibold instead of bold, and no italics, in a program.
- Left-aligned. Text that is cut ends in an ellipsis, and the whole of it can be reached somewhere.

## Layout ([Apple][layout])

- The most important comes first, at the top and on the left. Aligned things read as belonging together, indented ones as subordinate.
- Groups come from space first, then from a line or a box. Few things at once; the rest unfolds.
- It holds with larger text, on a narrow or low screen, and in every language it speaks: nothing cut, nothing overlapping, no sideways scrolling of a page. A wide
  table may scroll in its own box, but not when that hides the very column people came to compare.

## Materials ([Apple][materials])

- Acrylic is for what comes and goes: panels that open for a moment, menus ([Windows][acrylic]). Not on a site, not in layers, not two sheets edge to edge.
- Translucency shows where one is; it must not cost legibility. Calculate contrast over the worst thing behind it, a white window for light text.
- No text in the accent colour on acrylic: it rarely has the contrast.

## Motion ([Apple][motion])

- Only when it explains something: where a thing came from, that an input arrived. What people do many times a day, like opening the menu, does not make them wait.
- Input is never blocked by a running animation, and nothing is told by motion alone.
- In a program [Windows timings][wmotion]: 83 ms for a fade, 167 to 333 ms for something that moves in, 167 ms out.

## Icons ([Apple][icons])

- One simple idea each, in a metaphor people know, and one set: the same size, detail and stroke, as heavy as the text beside it.
- In a program from [Segoe Fluent Icons][wicons], on their own rather than in the middle of a text. On a site SVG. Other people's programs keep their own icons.
- Centred for the eye, which is not always the middle of the box.

## Writing ([Apple][writing])

- The important thing first, every word needed, no jargon. A button is a verb that says what happens. A link says where it leads, never "click here".
- An error stands next to its cause and says what to do. It blames nobody and has no "oops".
- An empty place says what belongs there and how to get it.
- One thing has one name everywhere: in the program, on the site and in its screenshots. Sentence case ([Windows][wtype]). Every language says the same, each in its own natural words.

## The system's settings

People switch these because they need them. A program reads them at start and again on [`WM_SETTINGCHANGE`][wmsc], not on the way to the first frame.

| Setting | Program | Site |
|---|---|---|
| Animation off | [`SPI_GETCLIENTAREAANIMATION`][spi] is false: show the end state at once | [`prefers-reduced-motion`][m-motion]: the same |
| Transparency off | Windows then draws [acrylic as a solid colour][acrylic], also in battery saver. For what we make translucent ourselves: [`UISettings.AdvancedEffectsEnabled`][uis]. Contrast has to hold on the solid colour too | Nothing translucent, nothing to do |
| Contrast theme | [`SPI_GETHIGHCONTRAST`][spi] has `HCF_HIGHCONTRASTON`: only the user's colours from [`GetSysColor`][sysc], in their pairs (`WINDOWTEXT` on `WINDOW`, `HIGHLIGHTTEXT` on `HIGHLIGHT`), no wash, a [2 px border][hc] around window and menus | [`forced-colors`][m-forced]: the browser replaces the colours and drops shadows. What is only a coloured area, such as a button, needs a border, which may be transparent otherwise |
| Larger text | [`UISettings.TextScaleFactor`][uis]: rows grow with it | Sizes in `rem` |

How Windows behaves with our own window is documented, not tried: look at the picture before you call it done.

## Using it

**Planning.** What the look must achieve becomes a scenario with a number: "dimmed text keeps 4.5:1 over a white window".

**Mockup.** Every variant follows these rules before the user sees it: contrast calculated, sizes measured, each state drawn. What breaks a rule is repaired, or named beside the picture with the
reason; the user may still choose it.

**Reviewing.** Look at the real thing, not only at the code: light, dark, a contrast theme, text at 200%, narrow, keyboard only. Read the code for sizes and colours. A finding:

> **What is wrong**, where (file and line, or picture), and whom it hits. *Seen*, *calculated* or *read in the code*.
> **Why:** the rule in your words, with the link to its page. Taste without a page is called an opinion.
> **How to fix it:** the smallest change, with the value.

What keeps people from reading or using it comes first, then what misleads, then polish. State the numbers that were checked and are fine in one line, and say what you did not look at. Nothing wrong is a result
too. If a rule and a page differ, the page is right: Apple and Microsoft change them. Everything here was read on 2026-12-22.

A lock sees only that this skill was loaded before the question about the look. The user judges the design with their eyes.

[a11y]: https://developer.apple.com/design/human-interface-guidelines/accessibility
[color]: https://developer.apple.com/design/human-interface-guidelines/color
[dark]: https://developer.apple.com/design/human-interface-guidelines/dark-mode
[type]: https://developer.apple.com/design/human-interface-guidelines/typography
[layout]: https://developer.apple.com/design/human-interface-guidelines/layout
[materials]: https://developer.apple.com/design/human-interface-guidelines/materials
[motion]: https://developer.apple.com/design/human-interface-guidelines/motion
[icons]: https://developer.apple.com/design/human-interface-guidelines/icons
[writing]: https://developer.apple.com/design/human-interface-guidelines/writing
[WCAG]: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
[touch]: https://learn.microsoft.com/en-us/windows/apps/develop/input/guidelines-for-targeting
[wtype]: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/typography
[acrylic]: https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic
[wmotion]: https://learn.microsoft.com/en-us/windows/apps/design/signature-experiences/motion
[wicons]: https://learn.microsoft.com/en-us/windows/apps/design/iconography/segoe-fluent-icons-font
[hc]: https://learn.microsoft.com/en-us/windows/apps/design/accessibility/high-contrast-themes
[spi]: https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-systemparametersinfoa
[sysc]: https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-getsyscolor
[wmsc]: https://learn.microsoft.com/en-us/windows/win32/winmsg/wm-settingchange
[uis]: https://learn.microsoft.com/en-us/uwp/api/windows.ui.viewmanagement.uisettings
[m-motion]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion
[m-forced]: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors
