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
  grid-template-columns: minmax(360px, 42%) minmax(0, 1fr);
  min-height: 100dvh;
  background: #fff;
  color: #16202a;
}

.admin-auth-shell__identity {
  position: relative;
  min-height: 100dvh;
  overflow: auto;
  background: #123f49;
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
  background: rgb(9 45 54 / 88%);
}

.admin-auth-shell__identity-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  padding: clamp(32px, 5vw, 72px);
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
  letter-spacing: 0;
  text-transform: uppercase;
}

.admin-auth-shell__brand small {
  color: rgb(255 255 255 / 68%);
}

.admin-auth-shell__logo-frame {
  display: grid;
  width: 54px;
  height: 54px;
  place-items: center;
  padding: 7px;
  border: 1px solid rgb(255 255 255 / 22%);
  border-radius: 8px;
  background: #fff;
}

.admin-auth-shell__logo {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.admin-auth-shell__identity-copy {
  max-width: 560px;
  margin: auto 0;
  padding: 80px 0;
}

.admin-auth-shell__eyebrow {
  margin: 0 0 18px;
  color: #83d6c8;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: uppercase;
}

.admin-auth-shell__identity-copy h1 {
  color: #fff;
  max-width: 520px;
  margin: 0;
  font-size: 52px;
  font-weight: 650;
  line-height: 1.08;
}

.admin-auth-shell__identity-copy p:last-child {
  max-width: 460px;
  margin: 24px 0 0;
  color: rgb(255 255 255 / 72%);
  font-size: 16px;
  line-height: 1.65;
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
  padding: 32px clamp(28px, 6vw, 92px) 24px;
  background: #fff;
}

.admin-auth-shell__mobile-brand {
  display: none;
}

.admin-auth-shell__form-wrap {
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  max-width: 460px;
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
