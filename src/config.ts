// Site-wide settings. Edit these, push, and Netlify redeploys.

export const SITE = {
  name: 'Signed by the Best',
  tagline: 'A father and son mailing every World Cup 2026 sticker to the players — one envelope at a time.',
  totalStickers: 980,
  lettersSent: 250, // update as you mail more
  hosts: 'Ali & Ibrahim',
  contactEmail: '', // e.g. hello@signedbythebest.com (leave empty to hide)
};

export const SOCIAL = {
  youtube: '', // e.g. https://youtube.com/@signedbythebest
  instagram: '', // e.g. https://instagram.com/signedbythebest
};

// Stripe Payment Links (create in Stripe Dashboard → Payment Links).
// Leave empty to show "coming soon". The sticker ID is passed as
// client_reference_id so you can see which letter each payment is for.
export const PAY = {
  sponsorLetter: '', // $4 — letter already in the mail
  adoptSticker: '', // $4 — not sent yet / needs a resend
  adoptTeam: '', // $60 — a whole national team
  pricePerLetter: 4,
  pricePerTeam: 60,
};

// Days without a reply before a letter shows as "Lost in the mail".
export const LOST_AFTER_DAYS = 180;
