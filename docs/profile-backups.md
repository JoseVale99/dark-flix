# Profile backups

DarkFlix remains local-first. No application database or account is required.
Under Manage profiles, download or import a versioned JSON backup containing
profiles, watchlists, watch history, episode progress, playback bookmarks,
language and theme. The backup excludes credentials, search history and external
player URLs. Restoring displays the profiles and timestamp first; it replaces
local data only after explicit confirmation. Download a local copy before
restoring.

## Optional Google Drive

The dedicated `darkflix-backups` Google Cloud project has Drive API and
`drive.appdata` enabled. The public web client is configured; the consent
screen is initially in Testing. On December 25, 2026, a real Google account
validated connection, write, list, read, and restore of synthetic profiles
from localhost. Production requires a live privacy page and public consent
configuration. No client secret is stored.

The app can save private snapshots in the user's own Google Drive appDataFolder
using Google Identity Services and the Drive API. It requests only
`https://www.googleapis.com/auth/drive.appdata`. No Drive-wide access, refresh
token, client secret or server is needed. Backup snapshots are independent, so
a later save on another device does not silently overwrite older copies.
The user must explicitly connect, save, or choose a snapshot to restore. This
is not background synchronization: the short-lived browser token expires and
the user may need to reconnect. The token stays in memory.

Manage profiles lets users switch Google accounts, disconnect without deleting
local data or snapshots, and permanently delete individual Drive backups after
confirmation. This uses the existing appDataFolder permission; Drive does not
support moving these files to the trash. Account switching clears the previous
account's list and pending choices. To revoke access entirely, use the Google
account connections page.

### Enable the integration

1. In [Google Cloud Console](https://console.cloud.google.com/), select or create
   a dedicated DarkFlix project and enable Google Drive API.
2. Configure Google Auth Platform branding and consent for the intended audience.
   Review Google's data usage requirements, provide the app's support information
   and privacy policy, and add test users if the app is in testing mode.
3. Create an OAuth client of type Web application. Add authorized JavaScript
   origins `https://darkflix.dpdns.org` and `http://localhost:4200` (and any
   other exact development origin used). No redirect URI is required for the
   GIS popup token model.
4. Copy only the public OAuth client ID (ending in
   `.apps.googleusercontent.com`) into `public/drive-backup-config.json`.
   Do not save a client secret, access token or refresh token in the repository.
5. Build and deploy the web app. Use a test account to connect, save a backup
   and restore a copy on a separate browser profile; do not replace real data
   without a local backup. Until a valid client ID is configured, the app offers
   local JSON backups and displays that Drive is not configured.

References: [Drive app data](https://developers.google.com/workspace/drive/api/guides/appdata),
[GIS token model](https://developers.google.com/identity/oauth2/web/guides/use-token-model).
