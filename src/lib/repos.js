// Plain words for why a repo didn't load. fetch_repo's errors repeat the whole URL, which already shows on the row.
export const repoProblem = (error) => {
  const e = String(error ?? '');
  const http = e.match(/HTTP (\d{3})/);
  if (http) return http[1] === '404' ? 'Not found (404). Check the address.' : `The server refused it (HTTP ${http[1]}).`;
  if (/Invalid repo URL|must be http/.test(e)) return 'Not a web address. It should start with https://';
  if (/Invalid index\.json/.test(e)) return "That address isn't a source list Dokusho can read.";
  if (/larger than/.test(e)) return 'The file is too large to be a source list.';
  if (/Failed to (fetch|read)/.test(e)) return "Couldn't reach the server. Check your connection.";
  return "Didn't load.";
};

/** A repo address people can read: github.com/owner/repo for GitHub raw files, else host + path without index.json. */
export const shortRepoUrl = (url) => {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean);
    if (u.hostname === 'raw.githubusercontent.com' && parts.length >= 2) return `github.com/${parts[0]}/${parts[1]}`;
    return (u.host + u.pathname).replace(/\/(index(\.min)?\.json)?$/, '');
  } catch {
    return url;
  }
};
