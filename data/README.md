# IPL Auction Player Database (`data/players.json`)

This file contains the standalone IPL Auction roster used by the application. You can add, remove, or update players and photo URLs (`imageUrl`) here without touching any UI code.

## Schema

Each entry in the JSON array follows this structure:

```json
{
  "id": "p001",
  "name": "Virat Kohli",
  "role": "BAT",
  "country": "India",
  "isOverseas": false,
  "basePrice": 200,
  "set": "M1",
  "auctionType": "MEGA",
  "imageUrl": "",
  "stats": {
    "matches": 252,
    "runs": 8004,
    "average": 38.67,
    "strikeRate": 131.97,
    "note": "All-time IPL leading run-scorer"
  }
}
```

### Field Reference
- `id`: Unique string identifier.
- `name`: Player full name.
- `role`: `"BAT"` (Batter) | `"BOWL"` (Bowler) | `"AR"` (All-Rounder) | `"WK"` (Wicketkeeper).
- `country`: Country name (e.g., `"India"`, `"Australia"`, `"England"`).
- `isOverseas`: `true` if non-Indian player (counts toward the 8-overseas squad limit).
- `basePrice`: Base price in **Lakhs** (`200` = ₹2.00 Cr, `150` = ₹1.50 Cr, `100` = ₹1.00 Cr, `75` = ₹75 L, `50` = ₹50 L, `30` = ₹30 L).
- `set`: Auction set code (`M1`, `M2`, `BA1`, `BA2`, `AL1`, `AL2`, `WK1`, `WK2`, `FA1`, `FA2`, `SP1`, `SP2`, `UBA`, `UAL`, `UWK`, `UFA`, `USP`).
- `auctionType`:
  - `"MEGA"`: Included only in Mega Auction rooms.
  - `"MINI"`: Included only in Small (Mini) Auction rooms.
  - `"BOTH"`: Included in both Mega and Mini Auction rooms.
- `imageUrl`: Optional headshot URL (falls back cleanly to a silhouette/initials avatar if blank or unavailable).
- `stats`: Career stats object (`matches`, optional `runs`, `strikeRate`, `average`, `wickets`, `economy`, `best`, `note`).
