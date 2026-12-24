import 'vuetify/styles';
import { createVuetify } from 'vuetify';
import { aliases, mdi } from 'vuetify/iconsets/mdi-svg';

import { initialTheme } from '@/util/preferences';

export default function makeVuetify(): ReturnType<typeof createVuetify> {
  return createVuetify({
    icons: {
      defaultSet: 'mdi',
      aliases,
      sets: { mdi },
    },
    theme: {
      defaultTheme: initialTheme(),
    },
    // There is no window to measure during the build: render the desktop
    // layout.
    ssr: import.meta.env.SSR ? { clientWidth: 1280, clientHeight: 800 } : false,
  });
}
