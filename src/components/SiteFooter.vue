<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const year = new Date().getFullYear();
</script>

<template>
  <footer class="site-footer py-12">
    <p
      class="pt-9 type-title text-center font-weight-light text-uppercase site-footer__line"
    >
      {{ t('copyright', { year }) }}
    </p>
    <p class="pt-2 pb-10 text-center type-subtitle font-weight-light">
      <router-link to="/privacy" class="site-footer__link">
        {{ t('nav-privacy') }}
      </router-link>
    </p>
  </footer>
</template>

<style scoped>
/* Room for the fixed controls in the bottom corners. */
.site-footer {
  padding-inline: 64px;
}

.site-footer__link {
  text-decoration: underline;
  text-underline-offset: 3px;
}
</style>
