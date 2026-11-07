// Site-wide settings. Edit these, push, and Netlify redeploys.

export const SITE = {
  name: 'Signed by the Best',
  tagline: 'A father and son mailing every World Cup 2026 sticker to the players — one envelope at a time.',
  totalStickers: 980,
  lettersSent: 250, // update as you mail more
  hosts: 'Ali & Ibrahim',
  contactEmail: 'signedbythebest@gmail.com',
};

// Paste full profile URLs. Empty = hidden.
export const SOCIAL = {
  instagram: 'https://www.instagram.com/signedbythebest',
  youtube: 'https://www.youtube.com/@signedbythebest-wc26',
  tiktok: '', // e.g. https://tiktok.com/@signedbythebest
};

// "Buy us a stamp" tip jar. Fans tip from their own Venmo / Cash App / bank.
// Fill in the project's handles (without @ or $). Empty = that option is hidden.
export const TIP = {
  venmo: '', // e.g. SignedByTheBest  → venmo.com/u/SignedByTheBest
  cashapp: '', // e.g. SignedByTheBest → cash.app/$SignedByTheBest
  zelle: '', // e.g. stamps@signedbythebest.com (use a project email, not personal)
  suggested: [3, 5, 10],
};

/** True once at least one tip handle is filled in; hides all "Buy a stamp" UI until then. */
export const TIPS_ON = Boolean(TIP.venmo || TIP.cashapp || TIP.zelle);

// Our own social handle to tag in fan shares (without @). Leave empty to skip.
export const HANDLE = 'signedbythebest';
export const HASHTAG = 'SignedByTheBest';

// Days without a reply before a letter shows as "Lost in the mail".
export const LOST_AFTER_DAYS = 180;
