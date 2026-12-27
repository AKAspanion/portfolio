<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import type { OwnerState } from '@/composables/useOwner';
import { errorCode } from '@/util/errorCode';

const props = defineProps<{
  state: OwnerState;
  /** Whether a session was refused, so signing in again is why this shows. */
  ended: boolean;
  signIn: () => Promise<void>;
}>();

const { t } = useI18n();

const failed = ref(false);

const message = computed(() => {
  if (props.state === 'not-allowed') return t('manage.not-allowed');
  return props.ended ? t('manage.session-ended') : t('manage.intro');
});

async function onSignIn() {
  failed.value = false;
  try {
    await props.signIn();
  } catch (error) {
    console.error('Could not sign in', errorCode(error));
    failed.value = true;
  }
}
</script>

<template>
  <v-progress-circular
    v-if="state === 'loading' && !ended"
    indeterminate
    class="mt-6"
    :aria-label="t('a11y.loading')"
  />
  <div v-else class="mt-6">
    <p
      class="type-title font-weight-light"
      :role="ended || state === 'not-allowed' ? 'alert' : undefined"
    >
      {{ message }}
    </p>
    <button type="button" class="sign-in type-subtitle mt-6" @click="onSignIn">
      {{ t('manage.sign-in') }}
    </button>
    <p v-if="failed" role="alert" class="type-subtitle mt-3">
      {{ t('manage.sign-in-failed') }}
    </p>
  </div>
</template>

<style scoped>
.sign-in {
  padding: 6px 16px;
  border: 1px solid currentColor;
  border-radius: 4px;
  cursor: pointer;
}
</style>
