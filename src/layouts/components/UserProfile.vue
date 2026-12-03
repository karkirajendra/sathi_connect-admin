<script setup lang="ts">
import { useAuthStore } from '@/store/auth'

const auth = useAuthStore()
const router = useRouter()

const primaryRole = computed(() => auth.admin?.roles?.[0]?.replace(/_/g, ' ') ?? 'Staff')

const signOut = async () => {
  await auth.logout()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <VMenu location="bottom end" offset="12">
    <template #activator="{ props }">
      <VBtn
        v-bind="props"
        variant="text"
        class="text-none profile-pill px-2"
        :aria-label="`Account menu for ${auth.admin?.full_name}`"
      >
        <VBadge dot location="bottom right" color="success" offset-x="2" offset-y="2">
          <VAvatar color="primary" variant="tonal" size="34">
            <span class="text-sm font-weight-bold">{{ auth.admin?.full_name?.charAt(0) }}</span>
          </VAvatar>
        </VBadge>
        <div class="d-none d-sm-flex flex-column align-start ms-2 text-start">
          <span class="text-body-2 font-weight-semibold lh-1">{{ auth.admin?.full_name }}</span>
          <span class="text-caption text-medium-emphasis text-capitalize lh-1 mt-1">{{ primaryRole }}</span>
        </div>
        <VIcon icon="ri-arrow-down-s-line" size="16" class="ms-1 text-medium-emphasis d-none d-sm-inline" />
      </VBtn>
    </template>
    <VCard min-width="260" class="overflow-hidden">
      <div class="px-4 py-3 bg-grey-50 border-b">
        <div class="text-body-2 font-weight-bold">{{ auth.admin?.full_name }}</div>
        <div class="text-caption text-medium-emphasis">{{ auth.admin?.email }}</div>
        <div class="d-flex flex-wrap gap-1 mt-2">
          <VChip v-for="role in auth.admin?.roles" :key="role" size="x-small" color="primary" variant="tonal" class="text-capitalize font-weight-semibold">
            {{ role.replace(/_/g, ' ') }}
          </VChip>
        </div>
      </div>
      <VList density="comfortable" class="py-1">
        <VListItem prepend-icon="ri-shield-keyhole-line" title="Account security" subtitle="Profile, password & 2FA" :to="{ name: 'settings' }" />
        <VDivider class="my-1" />
        <VListItem prepend-icon="ri-logout-box-r-line" title="Sign out" base-color="error" @click="signOut" />
      </VList>
    </VCard>
  </VMenu>
</template>

<style scoped lang="scss">
.profile-pill {
  height: auto !important;
  padding-block: 5px !important;
  border-radius: 12px !important;
  border: 1px solid rgba(var(--v-border-color), 0.7);
}

.lh-1 {
  line-height: 1.15;
}
</style>
