// Which address serves what: the public website on lohregroup.com, the client portal on
// portal.lohregroup.com and the admin area on admin.lohregroup.com. On a developer's machine the
// same three run as localhost, portal.localhost and admin.localhost.
const DOMAIN = 'lohregroup.com';
const LOCAL = /^(?:(?:admin|portal)\.)?localhost$|^127\.0\.0\.1$|^\[::1\]$/;

/**
 * What the host of this request is ('admin', 'portal' or 'site'), and the addresses of all three.
 * Every host that is not named here counts as the website: a preview address of the hosting, an
 * old deployment or a look-alike name can never show a sign-in page or reach the database.
 */
export function hostsOf(url) {
  const local = LOCAL.test(url.hostname);
  const origin = (name) => {
    if (!local) return `https://${name}${DOMAIN}`;
    const address = new URL(url.origin); // keeps http and the port of the local preview
    address.hostname = `${name}localhost`;
    return address.origin;
  };
  const base = local ? 'localhost' : DOMAIN;
  const area = url.hostname === `admin.${base}` ? 'admin' : url.hostname === `portal.${base}` ? 'portal' : 'site';
  return { area, local, site: origin(''), portal: origin('portal.'), admin: origin('admin.') };
}
