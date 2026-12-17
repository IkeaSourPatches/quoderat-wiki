import { createTheme } from '@mui/material';
import { Globe2, Scale, Users, Flame, ScrollText } from 'lucide-react';

// MUI theme, built once so it stays stable across renders.
export const theme = createTheme({
  palette: {
    primary: { main: '#2d5548' }, // Deep archive green.
    background: { default: '#f7f5ef' }, // Warm paper tone.
  },
  typography: {
    fontFamily: '"Avenir Next", "Segoe UI", sans-serif',
    button: { textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 5 },
});

// Static sidebar categories; each item pairs a display label with a Lucide icon.
export const categories = [
  { name: 'World & laws', icon: Globe2 },
  { name: 'The pantheon', icon: Scale },
  { name: 'Characters', icon: Users },
  { name: 'Creatures', icon: Flame },
  { name: 'Timeline', icon: ScrollText },
];

// Display notation, not additional canon. Social-law formulas are visual summaries.
// Incompleteness assumes a consistent, effectively axiomatized arithmetic theory T.
export const lawExpressions: Record<string, string> = {
  'ilar-hesabu': 'S(n) = n + 1',
  ensa: 'A = B ⇔ ∀x (x ∈ A ⇔ x ∈ B)',
  tertia: 'p ∨ ¬p',
  'the-spear-and-shield': '¬(p ∧ ¬p)',
  'the-open-question': '∃φ : T ⊬ φ ∧ T ⊬ ¬φ',
  'voss-halloran': 'ΔE = 0',
  // Rudolf claims strict increase in canon, rather than the usual weak inequality.
  'rudolf-ludwig': 'ΔS > 0',
  rushd: 't₁ < t₂ ∧ Q(t₂) := f(P(t₁), U)',
  'aldous-vane': '∀ O ∈ Organizations, ∃ E ⊂ O : |E| < ½|O| ∧ ◇Rules(E, O)',
  'lian-xiu': 'Qᴅ(P*) = Qˢ(P*)',
  'mattias-krane': '□∀X [Target(X) → ¬Reliable(X)]',
  // Finite sets A and B, with f mapping A to B.
  kalyan: '|A| > |B| ⇒ ∀f : A → B, ∃x ≠ y : f(x) = f(y)',
  sai: 'Planar(G) ⇒ χ(G) ≤ 4',
  // H ranges over total computable Boolean functions; P(x)↓ means it halts.
  akhil: '¬∃H ∈ TotalComputable ∀P, x : H(P, x) = 1 ⇔ P(x)↓',
  // A Mendelian segregation example, not a claim that all traits follow this ratio.
  zaid: 'Aa × Aa ⇒ P(AA) : P(Aa) : P(aa) = 1 : 2 : 1',
  vera: 'Undisturbed(L) ∧ Below(a, b) ⇒ Age(a) > Age(b)',
};
