# Onshell Desktop

`apps/desktop` — the Onshell console as a native application, for people who want
their own machine's terminal in the same window as their servers, and who would
rather their SSH traffic went straight to the host instead of through anyone's cloud.

The app opens local shells and connects directly to saved SSH hosts. Its workspace
and authorized SSH credentials are saved locally so an API outage does not block work.

## Why a desktop app exists

The browser console is good at what a browser can do. Two things it structurally
cannot do, and never will:

**It cannot open a shell on the machine it is running on.** A tab has no API for
spawning a process, and that is the sandbox boundary the web rests on, not an
oversight. Someone who wants their laptop's PowerShell next to their production box
has to run *something* locally. Today that something is `apps/agent`, and it reaches
the laptop the long way round — out to the gateway, back down the tunnel, into the
browser. It works, and it is absurd when the browser and the laptop are the same
machine.

**It cannot open a TCP connection to port 22.** A browser speaks HTTP and WebSocket,
so every browser SSH product on earth relays through a server that speaks SSH on the
user's behalf. That server necessarily holds the credential in memory for the life of
the session. It is an honest trade for a browser. It is an unnecessary one for a
native app, which can simply dial the host itself.

So the desktop app is not a wrapper around the website. It removes the relay from the
paths that never needed it.

## Connection paths

```mermaid
flowchart TB
  subgraph Desktop["Onshell Desktop (the user's machine)"]
    UI["Renderer — React + xterm.js<br/>bundled locally, no remote code"]
    Main["Main process"]
    PTY["node-pty"]
    SSH["ssh2"]
  end

  API["Onshell API"]
  Host["Customer's server"]
  Local["This machine's shell<br/>PowerShell / zsh / bash / WSL"]

  UI <-->|"IPC (contextBridge)"| Main
  Main -->|"periodic workspace sync and credentials<br/>HTTPS + bearer token"| API
  Main --> PTY --> Local
  Main --> SSH -->|"port 22, direct"| Host
```

### 1. This computer — local

`node-pty` in the main process, shell discovery shared with `@onshell/agent`. Opening
it involves no network at all: not the API, not the gateway, not the internet. Pull
the ethernet cable and the tab keeps working.

This is the path that made the desktop app worth building. The same shells the agent
exposes — PowerShell, cmd, WSL distributions, zsh, bash — served to a terminal on the
same machine, with nothing in between.

### 2. Direct — the desktop dials the host

`ssh2` in the main process opens the TCP connection to the host itself. The traffic
goes from the user's machine to their server. Onshell's gateway is not on the wire and
cannot be: it has no socket in this path.

The API checks role, host access, organization policy and device enrollment when
preparing offline credentials. Subsequent direct connections use the local encrypted
copy; they do not wait for the API. Session history is saved locally and uploaded
when synchronization succeeds.

The host must be reachable from this computer, over its LAN, VPN or the internet.
A server outage does not stop an SSH connection to a reachable host. Losing every
network route to a remote host does. Agent-only and gateway-local machines still
require their server/tunnel; they cannot become direct SSH hosts without a reachable
SSH address. Desktop SSH does not silently fall back to the gateway.

## Local data and synchronization (0.4.13)

Sign in online once and let the initial sync complete. The bottom status bar shows
how many hosts are ready for offline SSH, the last sync, pending changes, and errors.
Hosts, vault metadata, snippets, tasks, workspaces, notifications and history load
from the local copy. Settings and terminal layout remain local as before.

The main process checks the server every **60 seconds**, once at startup, and after
local changes. Opening panels only reads local data. Create, edit, delete, favorite,
credential rotation and notification-read operations are saved to an encrypted,
durable queue before the UI acknowledges them. New rows have stable, account-scoped
IDs, so restarting after a lost server response does not create a second copy.
Changes replay in order; simultaneous edits use the last server-accepted write for
the edited fields. Pending local changes remain overlaid on incoming snapshots.

An unreachable server preserves the last snapshot and queue. A rejected write stays
pending with its reason in the sync panel; fix the cause and choose **Sync now**, or
explicitly **Discard pending changes** to return to server data. Other desktop clients
receive changes on their next one-minute check; the web continues its revision polling.
Cloud account administration, enrollment, app downloads and sharing still need a server.

Snapshots, queued secrets and offline credentials use Electron safeStorage in the
main process (Windows DPAPI, macOS Keychain, Linux secret service). There is no plaintext
fallback, including Linux `basic_text`. Keep the OS keychain unlocked. The renderer
never receives private keys/passwords. Explicit sign-out removes this computer's
cached workspace, credentials and unsynced queue; it asks before dropping pending work.
Switching servers also signs out and clears the previous server's active local data.

Server-confirmed device or direct-access revocation clears cached connection grants
at the next sync. A disconnected machine cannot learn a new revocation until it
reconnects; rotate SSH credentials on the host when previously issued material must
stop working immediately. A transient network failure is not treated as revocation.

## Signing in

A native window can offer a password and nothing else. It cannot run Google's SSO
redirect, it cannot render a Turnstile widget, and it knows nothing about the session
the user's browser is very probably already holding. So for a growing share of accounts
the password form was not a worse option, it was an impossible one: an account created
with Google has no `passwordHash`, `POST /auth/login` returns `invalid_credentials` for
it unconditionally, and no password the person could type would ever have worked.

So the app offers two ways in, and the browser is the one it leads with.

### Sign in with browser

An OAuth-device-authorization-shaped flow: the app asks the server for a pending
sign-in, opens the user's real browser at it, shows a code, and waits to be told a
signed-in human approved it.

```mermaid
sequenceDiagram
  participant D as Desktop app
  participant B as The user's browser
  participant A as API

  D->>A: POST /desktop/auth/requests {machineName, platform, appVersion}
  A-->>D: {requestId, deviceSecret, userCode, verificationUrl, pollIntervalSeconds, expiresAt}
  Note over D: shows userCode in the window.<br/>deviceSecret never leaves the main process.
  D->>B: shell.openExternal(verificationUrl) — request id only, no code
  B->>A: GET /desktop/auth/requests/:id/preview (browser session)
  A-->>B: {machineName, platform, requestedAt, expiresAt} — never the code
  Note over B: person types the code from the app window<br/>and clicks Approve
  B->>A: POST /desktop/auth/requests/:id/approve {userCode}
  A->>A: constant-time code check, audit desktop.auth.approve
  loop every pollIntervalSeconds, until expiry
    D->>A: POST /desktop/auth/requests/:id/poll<br/>x-onshell-device-secret
    A-->>D: {status: pending}
  end
  A-->>D: {status: approved, user, accessToken, refreshToken} — once
  Note over D: same persist() path as a password sign-in:<br/>refresh token to the OS keychain, access token in memory
```

Rules the implementation has to keep:

| Rule | Why |
| --- | --- |
| The **user code is typed into the browser**, never carried in the URL | It is the only thing tying the approval to the machine that asked. A pre-filled code makes approval one click on a page that looks entirely legitimate — which is the phishing attack this flow shape invites |
| The page **never returns the code**, only what the client claimed about itself | Otherwise the id alone would be enough to complete somebody else's sign-in |
| Both secrets are stored **hashed** and compared in **constant time** | A heap read, a log line, or a timing loop must not be a way in |
| **One shot**: the poll that collects the tokens consumes the request | A second poll gets `expired`. An approved request that stayed collectable would make the device secret pointless |
| **Five minutes**, a five-attempt code cap, and a poll cap | Long enough to walk the code across, too short to leave lying around |
| Approval **mints for the approver's own account** | `userId` comes from the approver's access token; no field in the request can name anyone else |
| Approval and denial are **audited**, and the sign-in lands in the **login log** | `desktop.auth.approve` / `desktop.auth.deny`, plus an auth event when the session is actually issued |
| Pending requests live in **memory**, not a table | They are worthless after five minutes. Surviving an API restart would buy nothing and leave a table of half-finished sign-ins to age out |

The state machine and the reasoning behind each of those live in
[lib/desktop-auth.ts](../apps/api/src/lib/desktop-auth.ts); the routes are the thin
edge of it in [routes/modules/desktop.ts](../apps/api/src/routes/modules/desktop.ts),
and the browser side is [/desktop/authorize](../apps/web/src/app/desktop/authorize/page.tsx).

The device secret and the token pair never cross the IPC bridge. The renderer is handed
the code to display and a promise that resolves to "you are signed in" — same boundary
as everything else in this app.

### Password sign-in

Still there, as the alternative, and now it explains itself. Every code either auth leg
can return is mapped to a sentence: a rejected password, a per-account lockout with its
countdown, a bot-protection challenge this window cannot render (which says to use the
browser instead), a 404 that means the server address is wrong rather than the password,
a proxy answering with HTML instead of JSON, and a DNS or connection failure — which
used to throw inside the IPC handler and leave the button spinning on "Signing in…"
with no message at all.

A raw `invalid_credentials` is never shown to a person. That failure also carries the
Google hint, because the API cannot distinguish "wrong password" from "this account has
no password" without becoming an account-enumeration oracle for anyone with a word
list — so the app says both possibilities in the one message it already shows, to
everybody, which reveals nothing about any particular address.

## Credential authorization

`GET /desktop/offline-bundle` checks authentication, device enrollment/revocation,
role and organization direct-connect policy before decrypting anything. It only
exports credentials attached to accessible, directly reachable SSH hosts. This is
a persistent offline grant, separate from the older per-connection
`POST /desktop/leases` response. An unsynced host can still use an online lease.
Offline material is encrypted on disk and never returned over renderer IPC.

`PUT /desktop/offline-sessions/:id` synchronizes locally recorded session events.
The API scopes updates to their user and organization and checks host access before
accepting new session history. Session audit entries identify them as offline reports.

## Security boundaries inside the app

**The renderer never loads remote code.** The UI is built at package time and served
from the app bundle. Not the website in a frame, not a remote URL. A compromise of
onshell.cloud must not become code execution on every installed desktop, and the only
way to guarantee that is for the server to never be a source of executable code.

**`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.** The renderer
gets a typed `window.onshell` surface from the preload and nothing else — no `require`,
no `child_process`, no arbitrary path reads.

**The IPC surface is narrow and named.** Every channel is a specific verb
(`terminal.openLocal`, `ssh.connect`, `files.list`) with validated arguments. There is
no "run this command" channel and no "read this file" channel taking an unconstrained
path. The preload is the security review surface for this app; it is kept small enough
to read in one sitting.

**Tokens live in the OS keychain.** The refresh token goes through Electron's
`safeStorage` — Keychain on macOS, DPAPI on Windows, libsecret on Linux — not a JSON
file next to the config. Access tokens stay in memory.

**There is no auto-updater yet, and that is deliberate.** An updater downloads code and
runs it as you, which is only acceptable when the payload's signature can be checked —
and these builds are not code-signed yet. Shipping the download half before the
verification half is how a release channel becomes an attack channel. So the app checks
whether a newer version exists, says so, and opens the release page; installing is the
user's action. `src/main/runtime/updates.ts` is where an electron-updater feed goes once
the certificates are in place.

The workflow that produces the artifacts is in this repository either way. An installer
is a thing you run as yourself, and the only honest answer to "what is in it" is a build
recipe anyone can read: [.github/workflows/desktop.yml](../.github/workflows/desktop.yml).

## Relationship to the agent

`apps/agent` (the headless CLI) and this app now serve different people:

| | `apps/agent` | `apps/desktop` |
| --- | --- | --- |
| Runs on | servers, unattended machines | a person's own computer |
| Interface | terminal, service manager | window and tray |
| Purpose | *share* this machine with the workspace | *use* the workspace, and optionally share this machine |
| Consent | config file, local audit journal | tray presence, prompts, local audit journal |

The desktop app absorbs the agent's tunnel as a mode — "Share this computer" — so one
installer covers both directions: your laptop can reach your servers, and your laptop
can be reached from a browser elsewhere. `apps/agent-desktop`, the tray-only wrapper
around the agent, has been retired into this app.

Pairing is a click rather than a typed code, because the person is already signed in:
the app mints a pairing code through the API and spends it immediately. The code exists
to carry authority from a browser into a program that has none, and here the program
already has it.

The agent core keeps its own configuration file, separate from the app's. That is
deliberate — a shared machine stays paired, and stays revocable by whoever is sitting at
it, whether or not anyone is signed in to the desktop app. Two relationships, two
lifetimes.

Sharing is off until switched on, and the tray icon stays visible while it is on. A
remote-access program you cannot see running is spyware; the visible presence, and the
fact that quitting stops every session, is the difference.

## Layout

```text
apps/desktop
├── src/main/            Node side — window, tray, IPC handlers
│   ├── index.ts            lifecycle, window, tray, every handler
│   └── runtime/
│       ├── settings.ts     server URL and preferences (never secrets)
│       ├── vault.ts        safeStorage-backed token store
│       ├── session.ts      the API client, password and browser sign-in
│       ├── device.ts       this machine's enrolment, secret in the keychain
│       ├── terminals.ts    local / direct / relay, and which one you got
│       ├── ssh.ts          direct ssh2 shell, and credential leases
│       ├── relay.ts        gateway WebSocket, same path as the browser
│       ├── files.ts        local fs, SFTP, and relayed file routes as one shape
│       └── sharing.ts      "share this computer" — the @onshell/agent tunnel
├── src/shared/ipc.ts    the contract — read this to know what the UI can ask for
├── src/preload/         the whole bridge, in one readable file
└── src/renderer/        React + xterm.js, bundled by Vite
```

`packages/api-client` holds the HTTP client both this app and the web console use, so
the two cannot drift on what an endpoint means.

## Self-hosting

The server URL is a setting, asked for on first run and changeable afterwards. A team
running their own Onshell points the same signed installer at their own deployment;
nothing about the binary is tied to `onshell.cloud`.

## Building it

```bash
yarn workspace @onshell/desktop dev     # Vite + Electron, against a local server
yarn workspace @onshell/desktop dist    # installers for this OS
```

`node-pty` and `cpu-features` are native modules. A local Windows package build
therefore needs Visual Studio 2022 Build Tools with the **Desktop development
with C++** workload. The release workflow uses the pinned `windows-2022` runner,
which already has that toolchain; do not disable Electron's native rebuild to
work around a missing compiler, because the resulting installer can package a
module for the wrong ABI and fail only when a terminal opens.

## Cutting a release

The version in `apps/desktop/package.json` is what ends up in the installer names
and in the app's own "Onshell Desktop x.y.z", so bump it first and let the tag
match:

```bash
git tag desktop-v0.3.3
git push origin desktop-v0.3.3
```

That runs [.github/workflows/desktop.yml](../.github/workflows/desktop.yml) on
macOS, Windows, and Linux runners, and publishes the six installers as a GitHub
Release on `onshell-downloads` — the public repository the download page already
links to. `DOWNLOADS_TOKEN` has to be set for that; without it the job fails
loudly rather than finishing green having published nothing.

A tagged release does not require Apple credentials. While Apple Developer
access is unavailable, it publishes ad-hoc-signed macOS installers and a
platform-specific SHA-256 manifest; users follow the documented Gatekeeper
one-time approval flow. The ad-hoc signature seals the full Electron bundle but
does not establish publisher trust or replace notarization. If `MAC_CSC_LINK`,
`MAC_CSC_KEY_PASSWORD`, `APPLE_ID`,
`APPLE_APP_SPECIFIC_PASSWORD`, and `APPLE_TEAM_ID` are all present, the same
job signs and notarizes the app and verifies both x64 and arm64 bundles with
`codesign` and `spctl`. A partial secret set falls back to ad-hoc-signed output
rather than producing a misleading half-signed release.

Numbering starts at 0.2.0 rather than 0.1.0: `desktop-v0.1.x` tags already exist
from the old agent-only tray app, and reusing a version for different software
would make "which build is this" unanswerable from the tag alone.

Running the workflow by hand (`workflow_dispatch`) builds all three legs and
uploads them as run artifacts without publishing anything, which is the way to
check a packaging change before committing to a version number.

Everything below is what that workflow does under the hood. That workflow is public for the same reason the rest of this is: an
installer with an updater is a remote code execution channel, and the only honest
answer to "what is in the binary you want me to run as myself" is a recipe anyone can
read.

## Desktop 0.4.16: terminal application clipboard

Remote terminal applications can copy UTF-8 text through OSC 52 (up to 1,000,000
decoded bytes). This includes selections longer than 512 characters. The client
consumes the sequence rather than displaying it. Remote clipboard reads return
an empty value; intentional Paste still uses the local clipboard through a user
action. Clipboard writes from a remote application replace the local clipboard.

In mouse-aware full-screen apps, hold Shift while selecting text. macOS also
supports Option-click forced selection. Use the application's own Copy action
for content outside the currently rendered screen. Windows/Linux support
Ctrl+Insert and Shift+Insert in addition to existing shortcuts. Ctrl+C without
a selection still interrupts the remote program. Pasting uses xterm's paste
method so bracketed-paste mode is preserved when the remote application enables it.

Browser permission can prevent background clipboard writes; use the displayed
Copy terminal application text button to complete the copy with a user gesture.
Malformed/oversized requests are ignored. A multiplexer such as tmux may need
its own configured OSC forwarding; the client cannot copy text a remote program
or multiplexer never sends. Verify that layer separately.

Protocol references: https://invisible-island.net/xterm/ctlseqs/ctlseqs.html
and https://xtermjs.org/docs/api/terminal/interfaces/iparser/
