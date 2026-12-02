<script setup lang="ts">
import { useAuthStore } from '@/store/auth'

const auth = useAuthStore()
const router = useRouter()

const signOut = async () => {
  await auth.logout()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <VMenu location="bottom end" offset="12">
    <template #activator="{ props }">
      <VBtn v-bind="props" variant="text" class="text-none" :aria-label="`Account menu for ${auth.admin?.full_name}`">
        <VAvatar color="primary" variant="tonal" size="34" class="me-2">
          <span class="text-sm font-weight-medium">{{ auth.admin?.full_name?.charAt(0) }}</span>
        </VAvatar>
        <span class="d-none d-sm-inline">{{ auth.admin?.full_name }}</span>
      </VBtn>
    </template>
    <VList min-width="240">
      <VListItem :title="auth.admin?.full_name" :subtitle="auth.admin?.email" />
      <VListItem>
        <div class="d-flex flex-wrap gap-1">
          <VChip v-for="role in auth.admin?.roles" :key="role" size="x-small" color="primary" variant="tonal">{{ role.replace('_', ' ') }}</VChip>
        </div>
      </VListItem>
      <VDivider class="my-1" />
      <VListItem prepend-icon="ri-shield-keyhole-line" title="Account security" :to="{ name: 'settings' }" />
      <VListItem prepend-icon="ri-logout-box-r-line" title="Sign out" @click="signOut" />
    </VList>
  </VMenu>
</template>
