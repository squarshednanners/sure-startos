# Sure

## Documentation

- [Sure documentation](https://docs.sure.am) — using the app, bank connections, imports and AI

## What you get on StartOS

- A **Web Interface**, where you use Sure.
- A background worker, database and job queue, managed for you.
- A first admin account you create before the service starts, with public sign-up closed.
- Actions to recover accounts, control sign-ups and connect AI running on your own server.

## Getting set up

1. Run the **Create Admin Account** task with your email address, and save the password it shows.
2. Start Sure. The first start takes a few minutes.
3. Open the **Web Interface** and sign in.
4. Optional: run **Set Primary URL** to choose the address used by the Open button, email links and passkeys. Changing its host name later means registering passkeys again.
5. Optional: run **Configure Email** so Sure can send invitations and password resets.

## Using Sure

### Web interface

Where you add accounts, enter or import transactions, set budgets and connect banks. Sure's own settings are under **Settings**.

### Adding family members

1. Run **Sign-ups** and choose **People you invite from Sure**.
2. Invite them from Sure.

Choosing **Nobody** also stops invitations from working.

### If someone is locked out

Run **Reset Password** or **Reset Two-Factor Login**. Enter their email address, or leave it blank for the main admin.

### Bitcoin wallets

When you track a Bitcoin address, Sure asks a server running Mempool, the software behind mempool.space, about it. An Electrum server or Bitcoin node will not work in its place.

- If **Mempool** is installed on this server, Sure uses it. Mempool needs Fulcrum or Electrs selected as its indexer.
- If this server has never had Mempool, Sure asks the public mempool.space, which then sees your addresses.
- If you remove or stop Mempool after Sure has used it, Bitcoin lookups fail rather than going public. Run **Bitcoin Lookups** and choose the public one if you want that.
- To use a Mempool elsewhere, or to choose the public one, run **Bitcoin Lookups**.

Other blockchains and prices still come from public services.

### Stock prices and exchange rates

Yahoo Finance is used unless you choose another provider under **Settings > Self-Hosting** in Sure. It needs no key, and receives the ticker symbols and currencies Sure looks up.

### AI on your own server

AI features are off until you set them up.

1. Install and start **Ollama**, then download a model that supports tools. Open WebUI can do this.
2. Run **Connect Local AI** and pick the model.
3. In Sure, allow AI when it asks.

Sure sends a long request with every question. Without a capable graphics card, answers can take many minutes or never arrive. Choose **No local AI** to turn it off.

You can add a cloud provider in Sure's settings instead. That sends your data to the provider and may cost money.

### Your server's address

Sure connects out to fetch prices and to reach any bank or AI provider you add. If you publish Sure through a tunnel to keep your home IP private, send its outbound traffic through that tunnel too.
