import type { App } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { setupGuards } from './guards'

/**
 * meta.public: reachable without a full admin session (auth screens).
 * meta.permission: required permission(s) — mirrors, never replaces, the API check.
 */
export const router = createRouter({
  history: createWebHistory('/'),
  routes: [
    {
      path: '/',
      component: () => import('@/layouts/AuthLayout.vue'),
      children: [
        { path: 'login', name: 'login', component: () => import('@/views/auth/Login.vue'), meta: { public: true, title: 'Sign in' } },
        { path: 'mfa/challenge', name: 'mfa-challenge', component: () => import('@/views/auth/MfaChallenge.vue'), meta: { public: true, title: 'Two-factor' } },
        { path: 'mfa/enroll', name: 'mfa-enroll', component: () => import('@/views/auth/MfaEnroll.vue'), meta: { public: true, title: 'Set up two-factor' } },
      ],
    },
    {
      path: '/',
      component: () => import('@/layouts/DefaultLayout.vue'),
      children: [
        { path: '', redirect: { name: 'dashboard' } },
        { path: 'dashboard', name: 'dashboard', component: () => import('@/views/pages/Dashboard.vue'), meta: { title: 'Dashboard' } },
        { path: 'users', name: 'users', component: () => import('@/views/pages/users/UserList.vue'), meta: { title: 'Users', permission: 'users.view' } },
        { path: 'users/:id', name: 'user', component: () => import('@/views/pages/users/UserDetail.vue'), meta: { title: 'User', permission: 'users.view' } },
        { path: 'activities', name: 'activities', component: () => import('@/views/pages/activities/ActivityList.vue'), meta: { title: 'Activities', permission: 'activities.moderate', rides: false } },
        { path: 'rides', name: 'rides', component: () => import('@/views/pages/activities/ActivityList.vue'), meta: { title: 'Rides', permission: 'activities.moderate', rides: true } },
        { path: 'activities/:id', name: 'activity', component: () => import('@/views/pages/activities/ActivityDetail.vue'), meta: { title: 'Activity', permission: 'activities.moderate' } },
        { path: 'reports', name: 'reports', component: () => import('@/views/pages/reports/ReportList.vue'), meta: { title: 'Reports', permission: 'reports.manage' } },
        { path: 'reports/:id', name: 'report', component: () => import('@/views/pages/reports/ReportDetail.vue'), meta: { title: 'Report', permission: 'reports.manage' } },
        { path: 'reviews', name: 'reviews', component: () => import('@/views/pages/moderation/ReviewList.vue'), meta: { title: 'Reviews', permission: 'activities.moderate' } },
        { path: 'moderation-actions', name: 'moderation-actions', component: () => import('@/views/pages/moderation/ModerationHistory.vue'), meta: { title: 'Moderation history', permission: 'reports.manage' } },
        { path: 'catalog/:catalog(categories|interests|locations)', name: 'catalog', component: () => import('@/views/pages/catalog/CatalogPage.vue'), meta: { title: 'Catalog', permission: 'catalog.view' } },
        { path: 'matching', name: 'matching', component: () => import('@/views/pages/matching/MatchingPage.vue'), meta: { title: 'Matching', permission: 'matching.view' } },
        { path: 'staff', name: 'staff', component: () => import('@/views/pages/access/StaffList.vue'), meta: { title: 'Staff', permission: 'admins.manage' } },
        { path: 'roles', name: 'roles', component: () => import('@/views/pages/access/RoleList.vue'), meta: { title: 'Roles', permission: 'roles.manage' } },
        { path: 'audit', name: 'audit', component: () => import('@/views/pages/audit/AuditLog.vue'), meta: { title: 'Audit log', permission: 'audit.view' } },
        { path: 'analytics', name: 'analytics', component: () => import('@/views/pages/Analytics.vue'), meta: { title: 'Analytics', permission: 'users.view' } },
        { path: 'settings', name: 'settings', component: () => import('@/views/pages/Settings.vue'), meta: { title: 'Account security' } },
        { path: '403', name: 'forbidden', component: () => import('@/views/pages/Forbidden.vue'), meta: { title: 'Access denied' } },
      ],
    },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/pages/NotFound.vue'), meta: { public: true, title: 'Not found' } },
  ],
})

export default function (app: App) {
  setupGuards(router)
  app.use(router)
}
