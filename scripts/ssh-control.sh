#!/bin/bash
# SSH into the control node from your laptop.
#
# The control node has no Elastic IP, so its public IP changes after every
# stop/start. This script asks AWS for the current IP each time instead of
# relying on Terraform state.
#
# Usage:
#   scripts/ssh-control.sh              # interactive shell
#   scripts/ssh-control.sh 'ls -la ~'   # run one command
#   scripts/ssh-control.sh --ip         # just print the current IP

set -euo pipefail

REGION="${AWS_REGION:-ap-south-1}"
NAME_TAG="control_node-server"
SSH_USER="ubuntu"

# Key lives in terraform/, relative to this script's folder.
REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
KEY_FILE="$REPO_DIR/terraform/monitor-ssh-key"

IP=$(aws ec2 describe-instances \
    --region "$REGION" \
    --filters "Name=tag:Name,Values=$NAME_TAG" "Name=instance-state-name,Values=running" \
    --query 'Reservations[].Instances[].PublicIpAddress' \
    --output text)

if [ -z "$IP" ] || [ "$IP" = "None" ]; then
    echo "No running instance tagged Name=$NAME_TAG in $REGION (is it stopped?)" >&2
    exit 1
fi

if [ "${1:-}" = "--ip" ]; then
    echo "$IP"
    exit 0
fi

echo "Control node: $IP" >&2
exec ssh -i "$KEY_FILE" -o StrictHostKeyChecking=accept-new "$SSH_USER@$IP" "$@"
