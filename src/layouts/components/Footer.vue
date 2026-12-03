<template>
  <div class="admin-footer d-flex align-center justify-space-between text-medium-emphasis text-sm">
    <span>© {{ new Date().getFullYear() }} SathiConnect <span class="footer-separator">·</span> Administration</span>
    <span class="footer-audit d-none d-md-inline">Every action here is recorded in the audit log.</span>
  </div>
</template>

<style scoped lang="scss">
.admin-footer {
  min-block-size: 3.5rem;
  border-block-start: 1px solid rgba(var(--v-border-color), 0.6);
  font-size: 0.75rem;
}

.footer-separator {
  margin-inline: 0.25rem;
  color: rgb(var(--v-theme-primary));
}

.footer-audit {
  padding: 0.35rem 0.65rem;
  border: 1px solid rgba(var(--v-border-color), 0.6);
  border-radius: 999px;
  background: rgba(var(--v-theme-surface), 0.7);
}
</style>
