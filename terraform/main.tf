# Shared values used across the configuration.
# Resources are split by concern: security_groups.tf and ec2.tf.
# Terraform loads every .tf file in this directory together.

# Networking: for now everything runs in the account's default VPC, which
# already has public subnets and an internet gateway. A custom VPC with
# public/private subnets is parked in later/networking.tf.
data "aws_vpc" "default" {
  default = true
}

locals {
  # Prefix for resource names, e.g. "server-monitoring-dev-app-sg".
  name_prefix = "${var.project_name}-${var.env}"

  # Which entry in var.instances is the control node (app server).
  # Everything else in the map is treated as a worker.
  control_node_key = "control_node"

  # Split var.instances into the control node and the workers, so other files
  # can refer to "the control node" or "all workers" without repeating the filter.
  control_node = var.instances[local.control_node_key]

  workers = {
    for name, inst in var.instances : name => inst
    if name != local.control_node_key
  }
}
