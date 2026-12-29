import type { Locale } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";

/** The words of the account button and its menu (HeaderAccount). Only words: a header that needs nothing else asks no database. */
export function accountLabels(locale: Locale) {
  const t = getDict(locale);
  return {
    login: t.nav.login,
    language: t.ui.language,
    menu: {
      myAccount: t.shell.myAccount,
      dashboard: t.nav.dashboard,
      dashboardDesc: t.shell.dashboardDesc,
      profile: t.nav.profile,
      profileDesc: t.shell.profileDesc,
      admin: t.nav.admin,
      adminDesc: t.shell.adminDesc,
      support: t.shell.support,
      supportDesc: t.shell.supportDesc,
      logout: t.nav.logout,
      logoutTitle: t.shell.logoutTitle,
      logoutText: t.shell.logoutText,
      cancel: t.shell.cancel,
      close: t.ui.close,
      roles: t.shell.roles,
      more: t.userMenu,
      theme: { theme: t.ui.theme, light: t.ui.light, dark: t.ui.dark, system: t.ui.system },
      language: t.ui.language,
    },
    messages: t.messages.title,
    notifications: {
      title: t.community.notifications,
      empty: t.community.noNotifications,
      markAll: t.community.markAllRead,
      viewAll: t.community.viewAll,
      all: t.community.bellAll,
      unreadTab: t.community.bellUnread,
      newer: t.community.bellNew,
      earlier: t.community.bellEarlier,
      settings: t.community.bellSettings,
      remove: t.community.bellRemove,
      markRead: t.community.bellMarkRead,
      close: t.community.bellClose,
      noUnread: t.community.bellNoUnread,
      markAllText: t.community.bellAllText,
    },
  };
}
