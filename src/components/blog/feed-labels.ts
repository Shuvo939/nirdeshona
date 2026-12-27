import type { getDict } from "@/lib/i18n/dict";

import type { CommunityLabels } from "./feed-card";
import type { FeedLabels } from "./feed";

type Dict = ReturnType<typeof getDict>;

/** Labels for a feed of post cards (blog feed, profiles), from the page's dictionary. */
export function feedLabels(t: Dict): { labels: FeedLabels; community: CommunityLabels } {
  const F = t.blog.feed;
  return {
    labels: {
      read: F.read,
      minutes: t.section.minutes,
      team: F.team,
      seeMore: F.seeMore,
      readFull: F.readFull,
      options: F.options,
      hide: F.hide,
      showLess: F.showLess,
      report: F.report,
      photos: F.photos,
      blog: t.feed.card.blog,
      forYou: F.forYou,
      latest: F.latest,
      popular: F.popular,
      all: F.all,
      loadMore: F.loadMore,
      loading: F.loading,
      empty: F.empty,
      followingEmpty: t.feed.followingEmpty,
      followingLogin: t.feed.followingLogin,
      error: F.error,
      hidden: F.hidden,
      undo: F.undo,
      settings: F.settings,
      activity: { A: t.feed.activity, groups: t.groups },
      tune: F.tune,
      mute: F.settings.mute,
    },
    community: { ...t.community, copyLink: t.ui.copyLink },
  };
}
