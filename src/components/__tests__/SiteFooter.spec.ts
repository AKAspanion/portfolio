import { describe, expect, it } from 'vitest';

import { mountWithApp } from '@/test/mount';

import SiteFooter from '../SiteFooter.vue';

describe('SiteFooter', () => {
  it('shows the copyright line with the current year', async () => {
    const { wrapper } = await mountWithApp(SiteFooter);
    expect(wrapper.find('footer').text()).toContain(
      `© ${new Date().getFullYear()} ANKIT KUMAR`,
    );
    wrapper.unmount();
  });

  it('links the privacy policy', async () => {
    const { wrapper } = await mountWithApp(SiteFooter);
    const link = wrapper.find('a[href="/privacy"]');
    expect(link.exists()).toBe(true);
    expect(link.text()).toBe('Privacy policy');
    expect(link.attributes('target')).toBeUndefined();
    wrapper.unmount();
  });
});
