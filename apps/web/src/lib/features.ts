export const features = [
  {
    slug: "sftp",
    name: "SFTP file manager",
    lead: "Work on remote files beside the terminal that uses them.",
    category: "SFTP",
    sections: [
      {
        heading: "One host, a terminal and its files",
        text: "Open SFTP from a saved SSH host to browse directories, upload or download files, and edit remote text. Check the active host and remote path before changing a configuration. The file browser uses the remote account's permissions; it does not make a read-only account an administrator.",
      },
      {
        heading: "Choose the right connection path",
        text: "Browser transfers use the gateway's reachability. Desktop connects directly from your computer and can work with local files. If a host is on a private VPN, confirm which machine can reach it before diagnosing a transfer failure.",
      },
      {
        heading: "A practical configuration workflow",
        text: "Read the current file, keep a recoverable copy, edit the intended setting and use the application's own validation procedure before reloading it. Verify file ownership and permissions after an upload. A completed transfer does not by itself prove that a service accepted the new configuration.",
      },
    ],
  },
  {
    slug: "ssh-vault",
    name: "SSH credential vault",
    lead: "Attach the right key or password to a recognizable host.",
    category: "Security",
    sections: [
      {
        heading: "Separate identity from the saved address",
        text: "A host entry describes the destination and username; a vault entry holds authentication material. Attach a password or private key to the hosts that need it. Use recognizable labels without placing secret values in names, tags, notes or command snippets.",
      },
      {
        heading: "Understand where credentials are held",
        text: "Server vault entries use AES-256-GCM encryption. Browser SSH is brokered by the gateway. Desktop stores authorized offline material with the operating system's protected storage after online synchronization. The service operator's master key and an unlocked desktop remain important trust boundaries.",
      },
      {
        heading: "Plan changes at both ends",
        text: "Updating a vault value does not change what a remote SSH server accepts. Rotate authentication on the host, update the vault, synchronize affected desktop clients and test a new connection. A disconnected client cannot receive a revocation until it reconnects; host-side changes invalidate old credentials independently of portal synchronization.",
      },
    ],
  },
  {
    slug: "notebook",
    name: "DevOps notebook",
    lead: "Keep private operational context next to your server workspace.",
    category: "Notebook",
    sections: [
      {
        heading: "Capture context, not just commands",
        text: "Save a server investigation, maintenance observation or personal checklist in a note. Entries belong to their owner inside the current organization. A workspace notebook is useful for personal operational memory; it is not a shared team wiki or a credential store.",
      },
      {
        heading: "Organize without losing your place",
        text: "Pin frequently used notes, choose a color, search for the relevant entry and archive material you want to keep out of the active list. Trash provides a separate place for removed notes before permanent deletion. Check the organization and note title when similar investigations exist in different workspaces.",
      },
      {
        heading: "Read the saved history",
        text: "Notebook revisions preserve snapshots of note content and state with an action and timestamp. Use the history to inspect how an investigation evolved. Do not assume it records commands executed in a terminal, and keep the current note before manually bringing older text back. Permanently deleting a note removes its associated history.",
      },
    ],
  },
  {
    slug: "snippets",
    name: "SSH command snippets",
    lead: "Put reviewed commands in a useful order, close to their destination.",
    category: "Snippets",
    sections: [
      {
        heading: "Choose the appropriate scope",
        text: "Use personal snippets for your own commands, team snippets for shared routines and host-scoped snippets for a particular machine. Host-scoped entries follow host access; a command's presence is not permission to reach an unrelated server.",
      },
      {
        heading: "Maintain a small, ordered library",
        text: "Give each command a recognizable name and set its order number in the editor. Keep diagnostic commands easy to find and remove obsolete variants. A snippet's order is an organizational aid, not an execution dependency or a job scheduler.",
      },
      {
        heading: "Review the target before execution",
        text: "Confirm the selected terminal and account, read the command, and check any paths or environment-specific values. Sending a snippet returns keyboard focus to the terminal. Reusable text cannot guarantee that a command is suitable for production or safe to repeat after an interrupted session.",
      },
    ],
  },
  {
    slug: "team-access",
    name: "Team SSH access",
    lead: "Make access decisions about people, roles and specific hosts.",
    category: "Team access",
    sections: [
      {
        heading: "Start with responsibilities",
        text: "Use organization roles and effective host permissions to match access to a person's work. Owners and administrators have broad responsibilities; other roles and grants determine the hosts a member can use. Test an allowed destination and a denied destination using the intended role.",
      },
      {
        heading: "Review devices as well as memberships",
        text: "Enrolled desktop devices can receive authorized offline credentials. Review those devices when responsibilities change. Portal revocation affects a client after it learns the updated policy; immediate invalidation of previously issued SSH material requires action on the remote host.",
      },
      {
        heading: "Use records with their proper limits",
        text: "Connection history and audit events help explain recorded access and configuration changes. They are not a complete recording of shell commands. Desktop events can arrive after offline work, so distinguish the time of an event from the time it becomes visible on the server.",
      },
    ],
  },
  {
    slug: "self-hosting",
    name: "Self-hosted SSH manager",
    lead: "Run the portal infrastructure and choose the connection paths you operate.",
    category: "Self-hosting",
    sections: [
      {
        heading: "Know the services you are deploying",
        text: "Onshell's web interface, API, database and gateway have different responsibilities. The web presents the workspace, the API handles data and policy, and the gateway brokers browser sessions. Desktop direct SSH goes from the computer to its target and synchronizes authorized workspace data with the API.",
      },
      {
        heading: "Deploy code and database changes together",
        text: "Use the repository's deployment guide for environment configuration, TLS, process management and production updates. Regenerate Prisma Client before building schema changes, and apply production migrations before restarting dependent services. Back up the database and retain the encryption key securely.",
      },
      {
        heading: "Verify a complete operational path",
        text: "After deployment, test sign-in, host loading, a browser connection and a direct desktop connection from their actual networks. Check SFTP and a harmless workspace edit. Plan restore drills and access reviews; installing an open-source service does not automatically operate or secure it.",
      },
    ],
  },
] as const;
