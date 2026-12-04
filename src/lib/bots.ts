/*
 * Cheap request classification shared by the proxy and the view counter.
 * Plain string checks only: this runs on every request inside the free-plan CPU budget.
 */

/** Paths only vulnerability scanners ask for. Nothing on this site uses them. */
const SCANNER = /(?:\.(?:php\d?|asp|aspx|jsp|cgi|env|ini|bak|sql|old|swp|yml|yaml|log)(?:$|\/))|(?:^|\/)(?:wp-admin|wp-content|wp-includes|wp-login|wp-json|xmlrpc|phpmyadmin|pma|cgi-bin|\.git|\.svn|\.aws|\.ssh|\.vscode|vendor\/phpunit|actuator|boaform|HNAP1)(?:$|[/.?])/i;

export function isScannerPath(pathname: string): boolean {
  return SCANNER.test(pathname);
}

/** Crawlers, link previewers, monitors and HTTP libraries. Real browsers never match. */
const BOT_UA =
  /bot|crawl|spider|slurp|archiver|preview|fetch|monitor|scan|lighthouse|headless|phantom|puppeteer|playwright|selenium|curl|wget|python|httpclient|http-client|okhttp|java\/|go-http|node-fetch|axios|undici|facebookexternalhit|whatsapp|telegram|discord|skype|embedly|quora|pinterest|vkshare|bingpreview|google-?inspectiontool|apis-google|mediapartners|feedfetcher|ia_archiver|semrush|ahrefs|mj12|dotbot|petalbot|bytespider|gptbot|claude|anthropic|perplexity|ccbot|dataforseo|yandex|baidu|sogou|exabot|seznam/i;

export function isBotAgent(ua: string | null | undefined): boolean {
  if (!ua || ua.length < 20) return true;
  if (!/mozilla\/|opera\//i.test(ua)) return true;
  return BOT_UA.test(ua);
}
