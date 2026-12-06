# Server Monitoring

## Running the dashboard

There are three ways to run the dashboard. They use the same code and can run at the same time.

| | 1. Dev server | 2. Local nginx stack | 3. Server (AWS) |
|---|---|---|---|
| Use it for | working on the UI | testing the production build before deploying | the real dashboard |
| Runs on | your laptop | your laptop (Docker) | control node (Docker) |
| Data | real servers, through an SSH tunnel | fake demo data | real servers |
| Code changes | appear instantly on save | rebuild with `up --build` | commit, `git pull`, redeploy |
| Open | http://localhost:5173 | http://localhost:8080 | `http://<control node public IP>/` |

### 1. Dev server with real data

You need Node.js 20.19 or newer.

```bash
# Terminal 1: forward localhost:8000 to the API on the control node
ssh -i terraform/monitor-ssh-key -N -L 8000:localhost:8000 ubuntu@$(scripts/ssh-control.sh --ip)

# Terminal 2: start the dev server
cd frontend
npm install        # first time only
npm run dev
```

Vite forwards `/api/*` to `http://localhost:8000`. To use a different API, set `API_TARGET`, for example `API_TARGET=http://localhost:18000 npm run dev`. Sign in with `ADMIN_USERNAME` and `ADMIN_PASSWORD` from the control node's `deployment/.env`.

### 2. Local nginx stack with demo data

This runs the same containers as the server (PostgreSQL, FastAPI and nginx) on your laptop with Docker.

1. Create `deployment/.env.local` from the example. Git ignores this file.

   ```bash
   cp deployment/.env.example deployment/.env.local
   ```

   Fill in every required value. Any values work locally, but use letters and numbers only. Then set free ports. Port 8000 is usually taken by the SSH tunnel from option 1.

   ```
   WEB_PORT=8080
   API_PORT=18000
   ```

2. Start the stack. `-p local` keeps it separate from anything else you run.

   ```bash
   cd deployment
   docker compose -p local --env-file .env.local up -d --build
   ```

3. Add demo data. Point the script at the **API port**, not the nginx port, and use the `AGENT_API_KEY` from `.env.local`.

   ```bash
   python3 scripts/seed-demo-data.py http://localhost:18000 <AGENT_API_KEY>
   ```

   This creates two fake servers. `demo-ubuntu` has a CPU spike, which opens an alert and then resolves it, and a disk alert. `demo-amazon` has a service that is down and goes offline. Never run this script against the real server.

4. Open http://localhost:8080 and sign in with `ADMIN_USERNAME` and `ADMIN_PASSWORD` from `.env.local`.

Stop the stack and delete its data:

```bash
docker compose -p local --env-file .env.local down -v
```

Leave out `-v` to keep the demo database for next time.

### 3. Server (AWS control node)

Run these on the control node. `deployment/.env` must contain every required value from `deployment/.env.example`.

```bash
cd ~/server-monitoring && git pull
cd ansible
ansible-playbook playbooks/deploy-monitoring.yml     # agents (config and API key)
ansible-playbook playbooks/deploy-application.yml    # database, API and nginx dashboard
```

Then open `http://<public IP>/` from your laptop. `scripts/ssh-control.sh --ip` prints the public IP.
