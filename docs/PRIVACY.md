# Privacy

This fork of Twinmap has no account, no ads and no tracking. It sends nothing about you.

## When the app connects to the internet

- **Updates.** It looks for a newer version of itself among the releases of
  [drpurr/twinmap-forever](https://github.com/drpurr/twinmap-forever/releases) on GitHub.
- **Auction House prices.** About once an hour it fetches the prices of your auction house, asking
  for that house and nothing about you: from [Umbral Market](https://umbralmarket.com/forever) for EU
  and US, from [Forever AH](https://forever-ah.com) for KR and TW. Opening an item's chart asks the
  same site for that item's last week.
- **Links you open.** Feedback opens an issue on GitHub in your browser, filled with the details the
  window shows. You see every word, and nothing is posted until you post it yourself.

## What stays on your computer

- The app's log (`twinmap.log` in the app's data folder). Feedback can copy it or show its folder,
  so you can attach it to an issue yourself.
- What the app keeps of your characters, their picture included.

## The map on your home network

Off until you turn it on in Settings. Only devices on your home network that hold the code shown in
Settings can open it.

## What this fork removed

Upstream Twinmap has an optional "Help improve Twinmap" programme and an in-app Send button, both
sending to api.twinmap.app. This fork removes both: no minimap pictures, game log, error reports or
messages are sent anywhere.
