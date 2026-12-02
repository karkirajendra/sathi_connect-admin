<template>
  <VCard class="text-center pa-10" max-width="560" style="margin: 40px auto">
    <VIcon icon="ri-shield-cross-line" size="56" color="warning" class="mb-4" />
    <h4 class="text-h4 mb-2">Access denied</h4>
    <p class="text-medium-emphasis mb-6">Your role does not include this area. Ask a super-admin if you need access.</p>
    <VBtn :to="{ name: 'dashboard' }">Back to dashboard</VBtn>
  </VCard>
</template>
