<script setup lang="ts">
import fallbackLogo from '@/assets/logo.svg?url'

const props = withDefaults(defineProps<{
  brandName?: string | null
  logoSrc?: string | null
  backgroundImage?: string | null
  slogan?: string | null
}>(), {
  brandName: 'SathiConnect',
  logoSrc: null,
  backgroundImage: null,
  slogan: null,
})

const resolvedLogo = computed(() => props.logoSrc || fallbackLogo)
const currentYear = new Date().getFullYear()
</script>

<template>
  <main class="admin-auth-shell">
    <section
      class="admin-auth-shell__identity"
      aria-label="Administration portal"
    >
      <img
        v-if="backgroundImage"
        :src="backgroundImage"
        alt=""
        class="admin-auth-shell__background"
      >
      <div class="admin-auth-shell__shade" />

      <div class="admin-auth-shell__identity-content">
        <header class="admin-auth-shell__brand">
          <span class="admin-auth-shell__logo-frame">
            <img
              :src="resolvedLogo"
              :alt="`${brandName} logo`"
              class="admin-auth-shell__logo"
            >
          </span>
          <span>
            <strong>{{ brandName }}</strong>
            <small>Administration</small>
          </span>
        </header>

        <div class="admin-auth-shell__identity-copy">
          <p class="admin-auth-shell__eyebrow">
            Admin workspace
          </p>
          <h1>{{ slogan || 'Keep the community safe and running.' }}</h1>
          <p>Sign in to continue to the administration workspace.</p>

          <ul class="admin-auth-shell__pillars">
            <li><VIcon icon="ri-shield-keyhole-line" size="16" /> Mandatory two-factor authentication</li>
            <li><VIcon icon="ri-cookie-line" size="16" /> Host-only CSRF-protected sessions</li>
            <li><VIcon icon="ri-file-shield-2-line" size="16" /> Append-only administrative audit log</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="admin-auth-shell__workspace">
      <header class="admin-auth-shell__mobile-brand">
        <img
          :src="resolvedLogo"
          :alt="`${brandName} logo`"
        >
        <span>
          <strong>{{ brandName }}</strong>
          <small>Administration</small>
        </span>
      </header>

      <div class="admin-auth-shell__form-wrap">
        <slot />
      </div>

      <footer class="admin-auth-shell__workspace-footer">
        <span>Secure administrator access</span>
        <span>&copy; {{ currentYear }} {{ brandName }}</span>
      </footer>
    </section>
  </main>
</template>

<style scoped>
.admin-auth-shell {
  display: grid;
  grid-template-columns: minmax(380px, 44%) minmax(0, 1fr);
  min-height: 100dvh;
  background: rgb(var(--v-theme-background));
  color: rgb(var(--v-theme-on-surface));
}

.admin-auth-shell__identity {
  position: relative;
  min-height: 100dvh;
  overflow: auto;
  background:
    radial-gradient(640px circle at 15% 12%, rgb(45 212 191 / 22%), transparent 58%),
    radial-gradient(520px circle at 88% 88%, rgb(16 185 129 / 18%), transparent 56%),
    linear-gradient(155deg, #0b2d34 0%, #0f4448 52%, #0a2429 100%);
  color: #fff;
}

.admin-auth-shell__background,
.admin-auth-shell__shade {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.admin-auth-shell__background {
  object-fit: cover;
}

.admin-auth-shell__shade {
  background-image:
    linear-gradient(rgb(255 255 255 / 4%) 1px, transparent 1px),
    linear-gradient(90deg, rgb(255 255 255 / 4%) 1px, transparent 1px);
  background-size: 36px 36px;
}

.admin-auth-shell__identity-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  padding: clamp(32px, 5vw, 68px);
}

.admin-auth-shell__brand,
.admin-auth-shell__mobile-brand {
  display: flex;
  align-items: center;
  gap: 14px;
}

.admin-auth-shell__brand strong,
.admin-auth-shell__mobile-brand strong {
  display: block;
  font-size: 17px;
  font-weight: 700;
}

.admin-auth-shell__brand small,
.admin-auth-shell__mobile-brand small {
  display: block;
  margin-top: 2px;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.admin-auth-shell__brand small {
  color: rgb(255 255 255 / 68%);
}

.admin-auth-shell__logo-frame {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  padding: 7px;
  border: 1px solid rgb(255 255 255 / 26%);
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 8px 24px rgb(0 0 0 / 22%);
}

.admin-auth-shell__logo {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.admin-auth-shell__identity-copy {
  max-width: 540px;
  margin: auto 0;
  padding: 56px 0;
}

.admin-auth-shell__eyebrow {
  display: inline-block;
  margin: 0 0 18px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgb(131 214 200 / 32%);
  background: rgb(131 214 200 / 12%);
  color: #99f6e4;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.admin-auth-shell__identity-copy h1 {
  color: #fff;
  max-width: 520px;
  margin: 0;
  font-size: clamp(34px, 3.6vw, 48px);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.02em;
}

.admin-auth-shell__identity-copy > p:not(.admin-auth-shell__eyebrow) {
  max-width: 440px;
  margin: 20px 0 0;
  color: rgb(255 255 255 / 76%);
  font-size: 16px;
  line-height: 1.65;
}

.admin-auth-shell__pillars {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 32px 0 0;
  padding: 20px 0 0;
  border-top: 1px solid rgb(255 255 255 / 14%);
  list-style: none;
  color: rgb(255 255 255 / 86%);
  font-size: 13.5px;
}

.admin-auth-shell__pillars li {
  display: flex;
  align-items: center;
  gap: 10px;
}

.admin-auth-shell__pillars .v-icon {
  color: #5eead4;
}

.admin-auth-shell__identity-footer,
.admin-auth-shell__workspace-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  font-size: 12px;
}

.admin-auth-shell__identity-footer {
  color: rgb(255 255 255 / 58%);
}

.admin-auth-shell__security-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.admin-auth-shell__workspace {
  display: flex;
  min-width: 0;
  flex-direction: column;
  padding: 32px clamp(28px, 6vw, 84px) 24px;
  background: rgb(var(--v-theme-surface));
}

.admin-auth-shell__mobile-brand {
  display: none;
}

.admin-auth-shell__form-wrap {
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  max-width: 440px;
  flex: 1;
  margin: 0 auto;
}

.admin-auth-shell__form-wrap :deep(.admin-auth-form) {
  width: 100%;
}

.admin-auth-shell__workspace-footer {
  color: #788491;
}

@media (max-width: 900px) {
  .admin-auth-shell {
    grid-template-columns: 1fr;
  }

  .admin-auth-shell__identity {
    display: none;
  }

  .admin-auth-shell__workspace {
    min-height: 100dvh;
    padding: 24px clamp(20px, 7vw, 56px);
  }

  .admin-auth-shell__mobile-brand {
    display: flex;
  }

  .admin-auth-shell__mobile-brand img {
    width: 44px;
    height: 44px;
    object-fit: contain;
  }

  .admin-auth-shell__mobile-brand small {
    color: #71808e;
  }
}

@media (min-width: 901px) and (max-width: 1200px) {
  .admin-auth-shell__identity-copy h1 {
    font-size: 42px;
  }
}

@media (max-width: 520px) {
  .admin-auth-shell__workspace {
    padding: 20px;
  }

  .admin-auth-shell__workspace-footer {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }
}
</style>
