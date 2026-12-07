# Server Monitoring

A self-hosted monitoring system for Linux servers on AWS, built from scratch: infrastructure, agents, backend and dashboard.

A Python agent on each server collects CPU, memory, disk, service status and uptime every 5 minutes and sends them to a central API. The API stores the metrics in PostgreSQL and opens alerts when a threshold is crossed or a server stops reporting. A React dashboard shows each server's current status, history charts and open alerts.

## Features

- **Metrics:** CPU, memory, disk usage per mount, systemd service status and uptime
- **Two Linux distros:** Ubuntu and Amazon Linux workers, each with its own service list
- **Alerts:** CPU or memory above 90% (2 reports in a row), disk above 85%, a service that isn't active, and a server that has been offline for 11 minutes. Alerts resolve on their own when the problem clears. Thresholds can be changed in `deployment/.env`
- **Dashboard:** overview tiles, a server table, a detail page per server with CPU and memory history charts, and an alerts page
- **Security:** admin login with JWT for the dashboard, an API key for agents, a rate limit on login attempts in nginx, and SSH and web access limited to chosen IPs in the AWS security groups

## Architecture

```mermaid
flowchart LR
    subgraph AWS["AWS (EC2)"]
        subgraph W["Worker servers"]
            U["worker-ubuntu<br/>Python agent (cron)"]
            A["worker-amazon<br/>Python agent (cron)"]
        end
        subgraph C["Control node (Docker Compose)"]
            N["nginx :80<br/>React dashboard"]
            API["FastAPI :8000"]
            DB[("PostgreSQL")]
        end
    end
    U -- "POST metrics + API key" --> API
    A -- "POST metrics + API key" --> API
    N -- "/api/*" --> API
    API --> DB
    User["Browser"] -- "HTTP :80, JWT login" --> N
```

- **Terraform** creates the EC2 instances (a control node and two workers), the SSH key pair and the security groups, and writes the Ansible inventory.
- **Ansible** sets up the control node, installs the agent and its cron job on the workers, and deploys the application stack.
- **Docker Compose** runs three containers on the control node: PostgreSQL, the FastAPI backend, and nginx serving the React build.

## Tech stack

| Area | Tools |
|---|---|
| Cloud and infrastructure | AWS EC2, Terraform |
| Configuration and deployment | Ansible, Docker, Docker Compose |
| Agent | Python, cron |
| Backend | FastAPI, SQLAlchemy, PostgreSQL, JWT |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Recharts |
| Web server | nginx |

## Project structure

```
├── terraform/            EC2 instances, security groups, SSH key, inventory generation
├── ansible/              playbooks to set up the control node, deploy agents and the app
├── agent/                Python agent: collectors for CPU, memory, disk, services, uptime
├── backend/              FastAPI app (API, models, alert logic) and its Dockerfile
├── frontend/             React dashboard, its Dockerfile and nginx config
├── deployment/           compose.yaml for PostgreSQL, API and nginx; .env.example
├── config/               shared agent config (thresholds, services to check)
└── scripts/              Bash health check, SSH helper, demo data seeder
```

Each service has its own Dockerfile ([backend/Dockerfile](backend/Dockerfile), [frontend/Dockerfile](frontend/Dockerfile)), and [deployment/compose.yaml](deployment/compose.yaml) runs them together.

## Next steps

- HTTPS for the dashboard
- Email or Slack notifications for alerts
- A custom VPC with private subnets
- A CI/CD pipeline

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
