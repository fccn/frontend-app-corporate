import { EMAIL_DOMAIN_REGEX, parseEmailDomains } from './utils';

describe('EMAIL_DOMAIN_REGEX', () => {
  // The same cases as the backend tests (openedx-corporate tests/test_allowed_email_domains.py).
  it.each([
    '@empresa.com',
    'empresa.com',
    '@Empresa.COM',
    'sub.empresa.com.br',
    'xn--empres-gva.pt',
  ])('accepts the domain %s', (value) => {
    expect(EMAIL_DOMAIN_REGEX.test(value)).toBe(true);
  });

  it.each([
    '',
    '@',
    'empresa',
    '.*@empresa\\.com',
    '^@empresa.com$',
    'ana@empresa.com',
    '*.empresa.com',
    'empresa..com',
    '-empresa.com',
    'empresa.com.',
    '1.2.3.4',
    'empresa .com',
  ])('refuses %p, which is not a domain', (value) => {
    expect(EMAIL_DOMAIN_REGEX.test(value)).toBe(false);
  });
});

describe('parseEmailDomains', () => {
  it('splits on commas, trims and drops blanks', () => {
    expect(parseEmailDomains(' @empresa.com,, outra.pt , ')).toEqual(['@empresa.com', 'outra.pt']);
  });

  it('returns an empty list for an empty field', () => {
    expect(parseEmailDomains('  ')).toEqual([]);
  });
});
