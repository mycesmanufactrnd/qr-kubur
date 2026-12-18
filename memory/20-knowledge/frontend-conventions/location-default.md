# No GPS → Selangor (user decision 2026-12-18)

- `providers/LocationProvider.jsx`: once the GPS attempt ends with no position, `userState` is
  `DEFAULT_STATE` ("Selangor") and `isDefaultState` is true. A position outside every state
  polygon keeps `userState` null (pages use the coordinates). `DEFAULT_STATE_CENTER` for maps.
- "Near me" lists: pass filters through `listFilters(filters, userLocation, userState)` — no GPS
  → one state (picked in the filter, else the default), plain order, no distances (cards only
  show `distance` when present). Name/ids searches stay across all states.
- No more no-GPS dead ends: the `isNoGPS` card and the "Location not available" toasts were
  removed from the search pages, GraveService, MapView (opens on the state at `STATE_ZOOM`) and
  DonationPage ("nearby" = the default state; no auto-pick without GPS). `ShowNearLocation`
  says "Location off · showing {state}".
- Pitfall: lists read `isLocationLoading` for the skeleton — `userState` is null until the GPS
  attempt finishes, then switches to the default.
- `heritage.getHeritageByCoordinates` lists by filters (name order) without coordinates; its
  filter keys are whitelisted to entity columns (the key is in the SQL text; public endpoint).

Parent: [[index|frontend-conventions/]].
