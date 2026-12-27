---
title: Ads
description: Running your own banners and Google AdSense or Ad Manager units — places, targeting, caps, ad-free plans and ads.txt.
order: 6
updated: 2026-12-17
---

**Admin → Ads** (super admins only) runs advertising across the site. Nothing shows until **Show ads on the site** is on.

## Places

Ads appear only in fixed places: the home page (guests and members), the exam list, the end of a blog post and its sidebar on laptops, the community feed, the dashboard, the exam result page and above the footer. Each place can be switched off in **Settings and partners**, and **Most ads on one page** caps how many fill at once.

Ads never appear while an exam is being answered, on sign-in and sign-up pages, account settings, payment, the help agent page, embeds or the admin — whatever a campaign says.

## Campaigns

A campaign is one thing to show:

- **Image banner** — your picture (optionally a wide one for laptops) and a link.
- **Video** — an MP4 or WebM (up to 30 MB, uploaded or an https address) with a cover picture, caption and button. It plays muted while at least half on screen, pauses when scrolled away, and has a sound button. With "reduce motion" it waits for a tap.
- **Combined** — a picture or video on top, then a logo, headline, text and button, on a background colour of your choice.
- **Text card** — headline, a line of text, a small logo and a button.
- **Partner code** — HTML from a partner. It runs in a sealed frame with no access to the site, its cookies or anyone's account.
- **Google AdSense unit** — the ad unit id (`data-ad-slot`) from AdSense; needs the publisher id in settings.
- **Google Ad Manager unit** — the unit path (e.g. `/1234567/home`) and sizes (e.g. `320x100, 728x90`).

Choose its places, then who sees it: everyone, guests or members; Bangla or English pages; phones or laptops; students, teachers or general readers; levels (`hsc`, `ssc`, `admission`…) and groups. Member details come from each member's own setup answers and are only used to pick the ad — nothing about the viewer is stored. **Only under these pages** and **Never under these pages** take path prefixes such as `/blog` or `/exams`.

When several campaigns want a place, the highest **priority** wins; campaigns with the same priority share it by **weight**. Caps: per visitor a day (counted in their browser), impressions a day and in total (approximate, see below), and start/end times in Bangladesh time.

Clicks on our own banners go through `/api/ads/click`, which counts them and sends the visitor to the campaign's link. A campaign that has been shown can't be deleted — **Remove** ends it and keeps its numbers.

## Statistics and the advertiser's link

**Statistics** on a campaign shows impressions, clicks and click rate for 7, 30 or 90 days or all time, a day-by-day chart, each place, phones versus laptops, members versus visitors, and for videos how many started and how many were watched to the end. **Download CSV** gives the same per day.

**Make link** creates a private, read-only report page for the advertiser (no sign-in). Send it to whoever pays for the ad. **New link** replaces it (the old one stops working), and **Turn off** removes it.

## Numbers

An impression counts when at least half the ad was on screen for a second. Counts are buffered and written with the views every few hours, so the page and the daily/total caps lag by up to that long. Clicks inside AdSense or Ad Manager ads are counted by Google, not here.

## Ad-free plans and members

Turn off **Members see ads too** to show ads to guests only. To make a plan ad-free, give it the **Ad-free** feature in **Plans & limits** (any value other than off).

## Google AdSense

1. Add the site in AdSense and wait for approval.
2. Enter the **publisher id** (`ca-pub-…`). `/ads.txt` then carries Google's line automatically; add other partners' lines below it.
3. Either create ad units in AdSense and add each as a campaign, or allow **Auto ads** to let Google place ads by itself on pages where ads are allowed.

Changes reach visitors within a minute.
