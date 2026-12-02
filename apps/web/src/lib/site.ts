export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const WHATSAPP_DISPLAY = process.env.NEXT_PUBLIC_WHATSAPP ?? '+235 66 81 94 91';
export const WHATSAPP_DIGITS = WHATSAPP_DISPLAY.replace(/\D/g, '');
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_DIGITS}`;
export const CONTACT_EMAIL = 'contact@aide-tchad.org';
export const SEAT = { fr: 'Sarh, quartier Tatala I, Tchad', en: 'Sarh, Tatala I district, Chad', ar: 'سار، حي تاتالا 1، تشاد' } as const;

export const DOMAINS = ['HEALTH', 'EDUCATION', 'WATER', 'FOOD', 'PROTECTION'] as const;
export const DOMAIN_KEY: Record<(typeof DOMAINS)[number], 'health' | 'education' | 'water' | 'food' | 'protection'> = {
  HEALTH: 'health', EDUCATION: 'education', WATER: 'water', FOOD: 'food', PROTECTION: 'protection',
};
export const STATUS_INDEX = { PREPARATION: 0, ONGOING: 1, COMPLETED: 2, SUSPENDED: 3 } as const;
