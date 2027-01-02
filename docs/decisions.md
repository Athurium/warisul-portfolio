# What was decided, and why

## The brief

The owner, SM Warisul Alam Rafin, is Chief Vision Officer at Orpheus and founder of Athurium. Visitors are possible clients and people who want to know what kind of work this is. The old site was "minimalistic and basic" in the owner's words, and the first redesigns were a disappointment, because the old site already had complex animation and the new ones had less.

The owner asked for complex shapes, sophisticated motion and out-of-this-world ideas, with no creative limits. Smoothness matters just as much: stutter was reported once and is not acceptable.

## What the page has to do

1. Show, rather than claim, that the owner builds software, AI, websites and apps.
2. Send people to <https://projects.warisul.com/> and <https://homelab.athurium.com/>.
3. Get a first message written.
4. Say honestly why client work is not shown.

## What the owner liked, so keep it

- The horizon through a whole day
- The countless little applications, "One craft. A thousand applications."
- The QR code on the wall, filling the screen
- The redacted lines, "The client is ▇. We built ▇ for ▇."
- The three-ink portrait
- The bridge as the picture of how work goes
- The two lit piers for projects and homelab
- The About part

## What the owner rejected, so don't bring it back

| Dropped | Why | Replaced by |
|---|---|---|
| Pillar (or vase) and key, in "how it works" | the owner disliked them | the bridge |
| Cards for four projects | the page should point to the projects site | the Workshop pier |
| The list "What I work with" | same | nothing |
| A rushed QR code | no time to scan it | a slow rise, a hold, a slow fall |
| Particles in "It starts with a conversation" | awkward, could be read as something unpleasant | a voice message drawn as strokes |
| The sudden cut after layer 12/12 | felt abrupt | the rings open into a flower |
| The old line that all client work is under NDA | it did not match the real commitments | the three lines below |
| Any real client address | asked for a placeholder | example.com |
| Three paper labels behind the header's parts | looked stuck on | the sky's top colour dissolving down in the page's dots |
| Light bar behind the header (`header.busy`) | clashed with the horizon line and hid the sky | the sky's top colour dissolving down in the page's dots |
| Ten homelab tool buttons (Proxmox to Jellyfin) | named admin tools in public and didn't show what is running | one "See what's running" button linking to live.warisul.com |
| Flat homelab link buttons | owner chose rack blades from mock-ups | notched rack-blade links (amber 2U bay and teal 1U blade, both opening in a new tab with diagonal arrows), above the house with the moon shifted clear on portrait phones |
| Offline pill in the demo phone title row | crowded the title row and hid W and Today | full-width strip directly above the tabs (ink while offline, check-mark teal for "N sent"), height permanently reserved |
| "Do not add a logo to the top bar" (#62) | owner chose the sun logo from mock-ups on 2 January 2027 (#170) | inline 32 px sun SVG beside the name when it fits |
| White or text-colour sun logo fallback on orange skies | owner chose "wait always orange seems better no ?" (#170) | only the logo's two oranges (`#cf4a22` and `#f0683a`), whichever contrasts more |
| Redesigned, smaller flower | owner asked for the same flower, only framed so none of it is cut off on desktop | the same flower framed with `aiFit` on desktop (`small` unchanged) |
| Striped ball between the flower and the gears | stood alone without words before turning into gears | pieces rise straight from the flower into the gears |
| Flat Workshop "Walk in" button without arrow or stage notes | didn't match the homelab blades, hid that it opens in a new tab, and left the four states unexplained | B1 rack-blade sibling ("Browse the workshop" with diagonal arrow, LED stage chips, and fixed-height note strip) |

## Confidentiality wording

**Status: written from the owner's brief, not yet confirmed by the owner.** Ask before launch. The text is `const NDA` in `src/engine/page.js`.

- **Direct clients:** "When you hire me directly, outside my regular workplace, I personally guarantee strict confidentiality."
- **Enterprise:** "Most of my work with major enterprise clients, who put privacy first, stays protected under NDAs."
- **My workplace:** "That section is gated, because my work there involved security and internal tools."

What the owner asked for: a personal guarantee when clients engage directly, NDAs for most large enterprise work, and a note that the workplace section is gated because it involved security and internal tools. "Most" is the owner's word. Don't turn it into "all".

## Design choices made along the way

- **No UI framework in the browser.** The page is one canvas and a small amount of HTML. Astro builds the files, but React, Vue or Svelte would add weight and nothing else.
- **Dots, not smooth shading.** Everything is printed as coarse dots in eight inks that change with the hour. This gives the page its look and keeps it fast.
- **Words are real text.** Only the pictures are on the canvas, so words can be selected and read aloud.
- **The visitor's line stays.** The hills drawn at the start return in the board, the shores, the drawing on the phone and the last sunrise.
- **Nothing is sent.** The message is copied, and a mail link is offered. See [launch.md](launch.md).
- **The header sits on the sky itself.** A separate small canvas (`#skytop`) fills the top of the screen with `WD.P.c.top` and dissolves down using the page's 8x8 dot pattern (`ENG.B8`), with no bar or labels behind the header. Text is `#000` or `#fff`, whichever has stronger contrast (no hysteresis), toggling `header.dk` when `--hfg` flips to `#fff`. The right-side controls use rack keyplate buttons (#178, Option B): "Start a project" is a dark `#101425` blade with an orange rail (`#cf4a22` light, `#f0683a` dark), stepped border and drop shadow, while "See all", "In short" and phone "Menu" are transparent outlined monospace keys that let the sky through (with the orange rail on "Menu" when "Start a project" or "In short" moves into the overview). From `761` to `960 px` wide (min-height `501 px`), the top bar shows "Start a project" and "Menu" while "In short" moves into the overview header. Focus uses a `2 px` `--hfg` outline offset `5 px`. The clock's sun dot keeps a `1.25` stroke. Over the QR wall (`4.514`–`4.530` out, `4.648`–`4.664` back in), the sky layer dissolves in place dot by dot using position only, with dark text on the wall's paper and outer wall dots kept clear of the header text.
- **The sun logo stands beside the name (#170).** Chosen by the owner from mock-ups on 2 January 2027, an inline 32 px crisp-edges SVG sits inside `.brand` before the name's spans (`aria-hidden`, so the link's accessible name stays the name only) and snaps to whole CSS pixels in `measure()`. On desktop from `1000 px`, header side padding is `max(6vw, 20px)` so the name lines up with headings and the sun hangs 8 px to its left; from `761` to `999 px`, side padding stays `max(3vw, 16px)` with the sun before the name. On upright and sideways phones from `380 px` (leaving at least `12 px` free on both sides of the clock), the sun sits at `14 px` and the name at `54 px`; below `380 px` the sun is hidden. The sun is always orange — `#cf4a22` (with `#262433` loose pieces) on light skies and `#f0683a` (with `#fdf4e2` loose pieces) on dark skies, whichever contrasts more against the header's background (`c.top`, or `c.paper` over the QR wall), with a `0.22`–`0.24` luminance hysteresis band around the `0.2302` tie and a `200 ms` fill fade — and has no outline, glow or backing. When `.brand.on` is added during the opening, the sun body fades in and the eight loose pieces gather from the upper right within `450 ms`; scrolling back hides it with the name, while jumps (`.now`) and reduced motion show the finished sun immediately.
- **The Workshop uses design B1.** It pairs a 2U rack-blade "Browse the workshop" link (no small bar icon) with four LED stage chips under "Highlight a stage on the pier" and a full-width dark note strip (`aria-live="polite"`) explaining the active stage without shifting layout, kept clear of the crane post and homelab (`9.7`) CSS.
