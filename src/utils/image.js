// Cloudinary serves whatever format was uploaded (often AVIF, which iOS < 16 can't
// display). f_auto lets Cloudinary pick a format the browser supports, q_auto
// compresses, and the width cap keeps phone downloads small.
export const optimizeImage = (url, width = 600) => {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  if (/\/upload\/[^/]*f_auto/.test(url)) return url;
  return url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`);
};

// Hide an <img> that fails to load instead of showing the broken-image glyph + alt text
export const hideOnError = (e) => {
  e.currentTarget.style.visibility = 'hidden';
};
