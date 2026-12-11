# Legal, privacy and safety pages — design

Date: 2026-11-25 · Status: waiting for approval

## Intent

hyadeOS needs proper legal information in first-run setup (OOBE) and in Settings > About (under Activation and
Credits): license, terms of use, privacy, open-source notices, and safety tips and notices. Written to match what
the code actually does. Not legal advice: a lawyer should review before a public release.

## Decided with the user

- License: **Apache License 2.0**. Add `LICENSE` (full text) and `NOTICE` at the repo root; `package.json` (root and
  `system/`) say `Apache-2.0`.
- Contact: **contact.hyadeos@protonmail.com** and the Discord server (dsc.gg/mariowOS). The confirmations mailbox
  (confirmation.mariowos@gmail.com) is no longer named in the pages.
- Setup: a **required checkbox** ("I have read and accept the License and the Terms of use, and I have read the
  Privacy notice"); Next stays disabled until ticked; the date and document version are saved.
- **Terms of use** are included.

## Pages (one copy each, used by both setup and Settings)

New folder `system/desktop/legal/`, each page in English and Italian (follows the system language, with a switch,
like today's privacy page):

1. `license.html`: Apache 2.0 summary in plain words, the full text (from `LICENSE`), and third-party notices: the
   bundled fonts/icons/editor and the main packages, with their licenses.
2. `terms.html`: Terms of use: provided "as is" (no warranty), limits of liability as far as the law allows,
   development-preview notice (data loss possible, keep backups), acceptable use, third-party apps and websites are
   the responsibility of their makers, minimum age (14 in Italy; younger with a parent), changes to the terms.
3. `privacy.html`: the current notice (moved here), brought up to date: emails via the hyadeOS mail relay
   (Cloudflare) instead of Gmail; activation date; Bing photos on the new tab page; Chrome Web Store extensions;
   BigDataCloud location lookup for weather; contact = Discord only.
4. `safety.html`: Safety tips and notices: photosensitivity/epilepsy (animations, live wallpapers, Reduce motion),
   hearing (volume), breaks and posture, account safety (passwords, phishing, verify email), third-party apps and
   extensions (permissions, only install what you trust), backups and updates (don't switch off during an update),
   children (parental controls), no emergency calls, not for safety-critical use.

The old `desktop/license.html` and `desktop/privacy.html` stay as setup steps / redirects so nothing that links to
them breaks.

## Setup

The existing License step becomes a "Legal" step: a short summary, four links (License, Terms, Privacy, Safety)
opening the pages, and the checkbox. Accepting calls `POST /api/legal/accept` → `config.legalAccepted =
{ version: "2026-11-25", at: <ISO date> }`.

## Settings > About

Under Activation and Credits, three more rows: **Legal** (License, Terms of use, open-source notices),
**Privacy**, **Safety & notices**. They open the same pages inside About with the usual "‹ Title" back header.

## Also fixed (so the pages are true)

- Four Settings pages (Change channel, Roadmap, two profile pages) and the ACode app load Google Fonts despite the
  "fonts are local, nothing sent to Google" statement → they use the local fonts.
- README's "optional anonymous usage count" (no such code exists) → removed.

## Testing

Pages render in both languages; the setup checkbox blocks Next until ticked and records the acceptance; About rows
open the pages and come back; locale check unchanged.
