// Versioned lecture HTML is immutable: a new edition must use a new file name/URL.
export const IMMUTABLE_LECTURE_CACHE = 'public, max-age=31536000, immutable';
export const LOCAL_DEV_CACHE = 'no-store';
export const REVALIDATE_CACHE = 'public, max-age=0, must-revalidate';

const VERSIONED_LECTURE = /^learning\/modules\/protocol-\d+\/[A-Za-z0-9_.-]*_V[0-9][A-Za-z0-9_.-]*\.html$/;

export function isVersionedLectureHtml(publicPath) {
  return VERSIONED_LECTURE.test(publicPath);
}

export function cacheControlFor(publicPath, { local = false, disableCache = false } = {}) {
  if (disableCache) return LOCAL_DEV_CACHE;
  if (isVersionedLectureHtml(publicPath)) return IMMUTABLE_LECTURE_CACHE;
  return local ? LOCAL_DEV_CACHE : REVALIDATE_CACHE;
}
