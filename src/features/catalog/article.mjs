export function isArticleUrl(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      /^(www\.)?morettiforni\.com$/.test(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port &&
      !/^\/(?:it|en)?\/?$/.test(url.pathname) &&
      !/\/news\/?$/.test(url.pathname)
    );
  } catch {
    return false;
  }
}
