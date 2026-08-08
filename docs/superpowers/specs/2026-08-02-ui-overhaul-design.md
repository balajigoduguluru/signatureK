# UI Overhaul Design Document
**Date**: 2026-08-02  
**Purpose**: Rebuild UI from scratch focusing on typography, color palette, formatting, and content  

## Design Philosophy Alignment
Based on the existing design system documentation:

### Color Tokens (from 09_Design_System.md)
- Background: #0B0B0B (pure black)
- Surface: #111111 (slightly lighter black)
- Gold Accent: #C9A86A (luxury gold)
- Text (light): #F8F6F1 (off-white)
- Text (muted): #9A9A9A (medium gray)

### Current Implementation Analysis (globals.css)
Current CSS variables show deviation from design system:
- --color-brandBg: #2A2A2D (dark gray - should be #0B0B0B)
- --color-brandSurface: #323235 (dark gray - should be #111111)
- --color-brandDark: #FFFFFF (white - should be #F8F6F1 for text)
- --color-brandMuted: #A1A1AA (light gray - should be #9A9A9A)
- --color-brandGold: #E4C79F (pale gold - should be #C9A86A)
- --color-brandGoldHover: #D1B48C (darker pale gold)
- --color-brandBorder: rgba(255, 255, 255, 0.1) (semi-transparent white)

### Typography Scale (from 09_Design_System.md)
- Headings: Playfair Display — H1 48/40px, H2 36/30px, H3 28/24px (desktop/mobile)
- Body: Inter — Base 16px, Small 14px, Caption 12px

## Proposed Approach: Full UI Overhaul

### 1. Design System Alignment (Priority 1)
**Objective**: Correct all CSS variables to match the documented design system exactly.

**Changes Required**:
```css
/* Correct color values */
--color-brandBg: #0B0B0B;
--color-brandSurface: #111111;
--color-brandDark: #F8F6F1;
--color-brandMuted: #9A9A9A;
--color-brandGold: #C9A86A;
--color-brandGoldHover: /* calculate appropriate hover state */;
--color-brandBorder: rgba(255, 255, 255, 0.05); /* More subtle for luxury feel */

/* Ensure proper font usage */
--font-serif: var(--font-playfair), serif;
--font-sans: var(--font-inter), sans-serif;
```

**Trade-offs**:
- Pros: Immediate visual alignment with documented design system
- Cons: May require adjustments to components that relied on incorrect values

### 2. Typography Implementation Review
**Objective**: Ensure all heading and body text uses correct font families and sizes.

**Areas to Review**:
- All heading elements (h1-h6) use Playfair Display with correct sizes
- Body text uses Inter with correct sizes
- Font weights appropriate for luxury feel (lighter weights for headings, regular for body)

**Trade-offs**:
- Pros: Proper typographic hierarchy and brand consistency
- Cons: May need to adjust component spacing due to different font metrics

### 3. Component-Level Luxury/Minimal Aesthetic
**Objective**: Refine components to match luxury/minimal/editorial/cinematic philosophy.

**Key Areas**:
- **Buttons**: Primary buttons should use gold background with text-dark, subtle hover effects
- **Cards**: Minimal shadows, generous padding, proper spacing scale adherence
- **Forms**: Clean inputs with subtle borders, appropriate focus states
- **Navigation**: Sticky header with minimal items, proper spacing
- **Whitespace**: Generous use of spacing scale (4/8/16/24/32/48/64/96px)

**Trade-offs**:
- Pros: Elevated user experience matching luxury brand positioning
- Cons: Requires careful component audit and potential redesign

### 4. Content and Formatting Refinement
**Objective**: Ensure content presentation matches editorial/cinematic feel.

**Considerations**:
- Generous whitespace between sections
- Proper hierarchy and visual weight
- Subtle animations (Framer Motion) that don't distract
- Consistent alignment and spacing

## Implementation Plan

### Phase 1: Design System Correction
1. Update globals.css with correct color values
2. Verify font-family usage throughout application
3. Test basic rendering with corrected values

### Phase 2: Component Audit and Refinement
1. Header component - ensure luxury/minimal navigation
2. Footer component - proper spacing and typography
3. Button components - primary/secondary variants with correct styling
4. Card components - portfolio, pricing, testimonial cards
5. Form components - inputs, selects, textareas

### Phase 3: Page-Level Refinement
1. Homepage layout - hero section, showcase, portfolio highlights
2. Portfolio pages - album presentation, filtering, details
3. Admin dashboard - clean, functional interface
4. Auth pages - login, registration with premium feel

### Phase 4: Animation and Motion Refinement
1. Review all Framer Motion implementations
2. Ensure animations are subtle and content-first
3. Verify performance impact is minimal

## Success Criteria
- [ ] All CSS variables match documented design system exactly
- [ ] Typography uses correct font families and sizes throughout
- [ ] Components exhibit luxury/minimal/editorial/cinematic characteristics
- [ ] Whitespace and spacing follow the 4/8/16/24/32/48/64/96px scale
- [ ] Animations are subtle and enhance rather than distract
- [ ] Overall feel matches "Black background with gold accents, generous whitespace, premium typography, subtle motion — never busy or cluttered"

## Files to Modify
1. `signature-k/src/app/globals.css` - Primary design system corrections
2. `signature-k/src/components/` - All component files (Header, Footer, Button, Card, etc.)
3. `signature-k/src/app/(main)/` - Page-specific styling and layout
4. `signature-k/src/app/(auth)/` - Authentication page styling
5. `signature-k/src/app/admin/` - Admin dashboard components

## Dependencies
- No new dependencies required
- Uses existing Tailwind CSS setup
- Uses existing Framer Motion for animations
- Uses existing font imports (Playfair Display, Inter)

## Risks and Mitigation
1. **Risk**: Visual regression in existing components
   **Mitigation**: Comprehensive visual testing after each phase
   
2. **Risk**: Over-engineering simple components
   **Mitigation**: Stick to documented design system, avoid unnecessary complexity
   
3. **Performance Impact**: 
   **Mitigation**: Keep animations subtle, avoid unnecessary re-renders

## Next Steps
Upon approval of this design document, proceed to implementation planning using the writing-plans skill to create detailed implementation tasks.