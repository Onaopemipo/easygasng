import { analyticsPageAllowed, GOOGLE_ANALYTICS_ID } from '../../../packages/business-rules/src/analytics';
import { retainedPublicHomeNavigation } from '../../../packages/business-rules/src/home-navigation';
/** Reuse only anonymous public documents with fully allowlisted, query-free URLs. */
export function retainedPublicPageNavigation(currentUrl: string, destination: string) {
  if (retainedPublicHomeNavigation(currentUrl, destination)) return true;
  try {
    const from = new URL(currentUrl), to = new URL(destination, from);
    return !from.username && !from.password && !to.username && !to.password && from.origin === to.origin && analyticsPageAllowed(from) && analyticsPageAllowed(to);
  } catch { return false; }
}
export function prepareRetainedPublicNavigation(target: Window, destination: string) {
  if (!retainedPublicPageNavigation(target.location.href, destination)) return false;
  const window = target as Window & { gtag?: (...args: unknown[]) => void; easygasAnalyticsLoaded?: boolean; [key: string]: any };
  if (!window.easygasAnalyticsLoaded || window[`ga-disable-${GOOGLE_ANALYTICS_ID}`]) return false;
  const next = new URL(destination, target.location.href);
  // The existing container owns page views; update only its approved page metadata.
  window.gtag?.('set', { page_location: next.origin + next.pathname, page_referrer: '', page_title: 'EasyGas public website' });
  return true;
}
