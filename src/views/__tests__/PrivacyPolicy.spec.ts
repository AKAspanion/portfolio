import { afterEach, describe, expect, it, vi } from 'vitest';

import en from '@/assets/i18n/en/lang.json';
import hi from '@/assets/i18n/hi/lang.json';
import { useUiStore } from '@/stores/ui';
import { mountWithApp } from '@/test/mount';

import PrivacyPolicy from '../PrivacyPolicy.vue';

const loadAds = vi.hoisted(() => vi.fn());
vi.mock('@/util/ads', () => ({ loadAds, adsLoaded: () => false }));

const EMAIL = 'panditankit1995@gmail.com';
const ORIGINAL_TITLE = 'Ankit Kumar Pandit — Software Engineer';
const SECTIONS = [
  'who',
  'stored',
  'ads',
  'fonts',
  'hosting',
  'rights',
  'changes',
];

const canonicalLink = () =>
  document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
const addCanonical = () => {
  const link = document.createElement('link');
  link.rel = 'canonical';
  link.href = 'https://spanion.in/';
  document.head.appendChild(link);
};

afterEach(() => {
  canonicalLink()?.remove();
  document.title = '';
  loadAds.mockClear();
});

describe('PrivacyPolicy', () => {
  it('shows the heading and one heading per section', async () => {
    const { wrapper } = await mountWithApp(PrivacyPolicy, {}, '/privacy');
    expect(wrapper.find('h1').text()).toBe('Privacy policy');
    expect(wrapper.findAll('h2')).toHaveLength(SECTIONS.length);
    for (const h2 of wrapper.findAll('h2')) expect(h2.text()).not.toBe('');
    wrapper.unmount();
  });

  it('links the contact email once and names it in the who section', async () => {
    const { wrapper } = await mountWithApp(PrivacyPolicy, {}, '/privacy');
    expect(wrapper.findAll(`a[href="mailto:${EMAIL}"]`)).toHaveLength(1);
    expect(wrapper.find('section').text()).toContain(EMAIL);
    wrapper.unmount();
  });

  it('points the canonical link at /privacy while shown and restores it', async () => {
    addCanonical();
    const { wrapper } = await mountWithApp(PrivacyPolicy, {}, '/privacy');
    expect(canonicalLink()?.getAttribute('href')).toBe(
      'https://spanion.in/privacy',
    );
    wrapper.unmount();
    expect(canonicalLink()?.getAttribute('href')).toBe('https://spanion.in/');
  });

  it('sets the title while shown and restores it', async () => {
    document.title = ORIGINAL_TITLE;
    const { wrapper } = await mountWithApp(PrivacyPolicy, {}, '/privacy');
    expect(document.title).toBe('Privacy policy — Ankit Kumar Pandit');
    wrapper.unmount();
    expect(document.title).toBe(ORIGINAL_TITLE);
  });

  it('describes itself to link previews while shown', async () => {
    const { wrapper } = await mountWithApp(PrivacyPolicy, {}, '/privacy');
    const url = () => document.head.querySelector('meta[property="og:url"]');
    expect(url()?.getAttribute('content')).toBe('https://spanion.in/privacy');
    wrapper.unmount();
    expect(url()).toBeNull();
  });

  it('copes with a head that has no canonical link', async () => {
    const { wrapper } = await mountWithApp(PrivacyPolicy, {}, '/privacy');
    expect(() => wrapper.unmount()).not.toThrow();
    expect(canonicalLink()).toBeNull();
  });

  it('is indexable: no robots meta', async () => {
    const { wrapper } = await mountWithApp(PrivacyPolicy, {}, '/privacy');
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
    wrapper.unmount();
  });

  it('enables the page controls and requests no ads', async () => {
    const { wrapper } = await mountWithApp(PrivacyPolicy, {}, '/privacy');
    expect(useUiStore().loaded).toBe(true);
    expect(loadAds).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('opens external links safely in a new tab, to Google', async () => {
    const { wrapper } = await mountWithApp(PrivacyPolicy, {}, '/privacy');
    const external = wrapper.findAll('a[target="_blank"]');
    expect(external.map((a) => a.attributes('href'))).toEqual([
      'https://policies.google.com/technologies/partner-sites',
      'https://myadcenter.google.com/',
    ]);
    for (const link of external) {
      expect(link.attributes('rel')).toContain('noopener');
      expect(link.attributes('href')).toMatch(/^https:\/\//);
      expect(link.text()).toContain('opens in a new tab');
    }
    wrapper.unmount();
  });

  it('links back to the portfolio', async () => {
    const { wrapper } = await mountWithApp(PrivacyPolicy, {}, '/privacy');
    expect(wrapper.find('a[href="/"]').text()).toContain(
      'Back to the portfolio',
    );
    wrapper.unmount();
  });

  it('shows the last-updated date', async () => {
    const { wrapper } = await mountWithApp(PrivacyPolicy, {}, '/privacy');
    expect(wrapper.text()).toContain('Last updated: December 28, 2026');
    wrapper.unmount();
  });
});

describe('what the policy says about the blog', () => {
  const FIREBASE = [
    'Cloud Firestore',
    'Cloud Storage for Firebase',
    'Cloud Functions for Firebase',
  ];

  it.each([
    ['English', en, 'site owner alone', 'accounts for visitors'],
    ['Hindi', hi, 'सिर्फ़ साइट का मालिक', 'विज़िटर के लिए कोई अकाउंट नहीं'],
  ])('names the only sign-in (%s)', (_name, lang, owner, noAccounts) => {
    const { body } = lang.privacy.sections.stored;
    expect(body).toContain(owner);
    expect(body).toContain(noAccounts);
  });

  it.each([
    ['English', en],
    ['Hindi', hi],
  ])('names what Firebase keeps in the browser (%s)', (_name, lang) => {
    const { body } = lang.privacy.sections.stored;
    expect(body).toContain('IndexedDB');
    expect(body).toContain('firebase-heartbeat-database');
  });

  it.each([
    ['English', en, 'The home page, the project pages and the blog show ads'],
    ['Hindi', hi, 'होम पेज, प्रोजेक्ट पेजों और ब्लॉग पर'],
  ])('says where ads show (%s)', (_name, lang, where) => {
    expect(lang.privacy.sections.ads.body).toContain(where);
  });

  it.each([
    ['English', en, 'may log each request, including your IP address'],
    ['Hindi', hi, 'हर अनुरोध को लॉग कर सकती हैं, जिसमें आपका IP पता'],
  ])('names the services that hold the posts (%s)', (_name, lang, logs) => {
    const { body } = lang.privacy.sections.hosting;
    for (const service of FIREBASE) expect(body).toContain(service);
    expect(body).toContain(logs);
  });

  it.each([
    ['English', en, 'your browser loads it from YouTube'],
    ['Hindi', hi, 'आपका ब्राउज़र उसे YouTube से लोड करता है'],
  ])('says a video contacts YouTube (%s)', (_name, lang, loads) => {
    expect(lang.privacy.sections.hosting.body).toContain(loads);
  });
});
