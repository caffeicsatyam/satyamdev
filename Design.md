# Portfolio design direction

## Intent

This portfolio should feel like an independent creative developer’s point of view, not a template. The experience is editorial, kinetic, and quietly confident: wide breathing room, a strong typographic rhythm, and motion that rewards attention rather than competing for it.

**Design principle:** every visual must establish either craft, personality, or proof. If it does none of those, leave it out.

## Visual language

| Layer | Decision |
| --- | --- |
| Mood | Editorial, tactile, precise, human |
| Base | Warm paper `#ECE9E1` with ink `#14221D` |
| Energy | Acid lime `#D4FF4E` for active/status states; vermilion `#FC5B30` for the closing contact moment |
| Type | DM Sans for utility/copy; DM Mono for labels; Playfair Display italic for emphasis |
| Texture | Low-opacity film grain only; no glassmorphism, floating gradients, or decorative 3D blobs |
| Layout | Full-bleed moments punctuated by a disciplined 4vw edge gutter |

## Current image: International Summit portrait

**Source:** `assets/photos/portrait-international-summit-original.jpg`  
**Role:** personal proof point in the **About** section—not a project thumbnail and not a full-page wallpaper.

The image has three useful signals: a warm, direct portrait; the surrounding international flags; and the summit context. Keep those signals visible. It is stronger as a quiet editorial panel after the introductory copy than as a conventional headshot at the top of the page.

### Treatment

- Use a vertical portrait crop: `aspect-ratio: 4 / 5` on desktop and `3 / 4` on mobile.
- Use `object-fit: cover` with an initial `object-position: 66% 58%`; tune only after checking the final crop at each breakpoint.
- Preserve the face, a band of flags, and enough of the summit signage to suggest the setting. The signage does not need to be fully readable.
- Add a restrained 1px ink frame or a small mono caption such as `PERSONAL / INTERNATIONAL SUMMIT`; do not put a large title over the image.
- Keep the source photo intact. Cropping, subtle contrast adjustment, and responsive framing must be non-destructive in CSS until a final export is needed.
- Do not apply a faux film frame, neon glow, cut-out silhouette, or AI-generated background to this photo.

### Proposed markup when the image is inserted

```html
<figure class="portrait-panel reveal">
  <img
    src="assets/photos/portrait-international-summit-original.jpg"
    alt="Satyam Chaturvedi at an international summit, surrounded by national flags"
  />
  <figcaption>Personal / International Summit</figcaption>
</figure>
```

```css
.portrait-panel {
  width: min(34vw, 470px);
  margin-left: auto;
  border: 1px solid rgba(242, 240, 233, .42);
}

.portrait-panel img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  object-position: 66% 58%;
  filter: contrast(1.04) saturate(.9);
}

.portrait-panel figcaption {
  padding: 10px 12px;
  color: #A8B0A8;
  font: 10px/1.4 "DM Mono", monospace;
  letter-spacing: .045em;
  text-transform: uppercase;
}
```

## Page composition

1. **Hero — statement before résumé.** Keep the opening mostly typographic: a concise line about the work, the role, and a small scroll invitation. The portrait should not compete with this first impression.
2. **Capability ticker — a single active seam.** The moving strip names the practice: digital experiences, creative direction, and creative development.
3. **Selected work — proof through cases.** Each project leads with a generous visual, number, concise outcome, and case-study link. No grid of anonymous cards.
4. **About — personality plus evidence.** Pair a brief personal statement with the summit portrait, availability, location, and short credibility facts.
5. **Services — useful and specific.** State what is offered, not vague traits: direction, digital design, creative development.
6. **Contact — one high-energy conclusion.** Vermilion field, oversized invitation, direct email, and only real social links.

## Motion rules

- Reveal text and sections only once as they enter view; use 600–1,150ms easing with a soft deceleration.
- Project artwork may respond to hover with minor crop/scale movement. Keep the interaction under 1% scale and avoid parallax stacks.
- The custom cursor appears only on fine pointers and only over interactive project surfaces.
- The ticker is the only infinite animation.
- Respect `prefers-reduced-motion`: show content immediately, stop the ticker, and remove cursor/magnetic movement.

## Image intake for future photos

For every new image, record its intended role before adding it:

| Role | Preferred framing | Use |
| --- | --- | --- |
| Portrait / presence | 4:5 or 3:4 | About or speaking/press section |
| Process | 4:3 or 16:10 | Case-study detail, paired with an observation |
| Project outcome | 16:10 or 3:2 | Selected-work lead visual |
| Event / recognition | 3:2 or 16:9 | Credibility band, never a generic gallery |

Keep originals in `assets/photos/`. Create a separate `-web` export only after final crop and compression choices are approved. Every image needs meaningful alt text based on what it contributes to the story; do not use filenames as alt text.

## Evidence of practice

The coding-practice assets form one contained editorial section after Services:

- The current contribution chart is the lead artifact: visible evidence of regular work, framed in ink.
- The December 2024 chart is a smaller archival counterpoint, showing continuity rather than a one-off milestone.
- The 200-day, 365-day, 500-day, and 2026 annual badges are presented together as a numbered archive. They retain their original proportions and receive no additional decorative treatment.
- This material supports a statement about discipline and systems thinking. It must not be presented as a separate “achievement dashboard.”

## Guardrails

- No stock-photo filler, dashboard mosaics, fake testimonials, or invented client logos.
- No more than one primary image per section.
- Avoid a “skills cloud.” Put skills in context with projects and services instead.
- Use the lime only for status, interaction, or a deliberate accent—never as a page background.
- Maintain readable contrast, visible keyboard focus, and full reduced-motion support.
