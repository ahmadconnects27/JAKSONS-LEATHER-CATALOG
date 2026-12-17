import { StudioProfile } from '../types/catalog';

export const HERO_ATELIER_IMAGE =
  '/assets/aistudio/WhatsApp_Image_2026-04-27_at_12.04.41_PM_784d84fb.jpeg';

export const DEFAULT_STUDIO_PROFILE: Omit<StudioProfile, 'ownerId'> = {
  brandName: "Jakson's Leather",
  tagline: 'Timeless silhouettes crafted in crocodile-embossed, pebbled, and full-grain leather.',
  originCity: 'Signature Leather Collection',
  currency: 'USD',
  craftStatement:
    'Every piece in the collection pairs structured boutique silhouettes with rich embossed and pebbled hides, custom brass and gunmetal hardware, and enduring everyday proportions.',
  isPublic: true,
};
