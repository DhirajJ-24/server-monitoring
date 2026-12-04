locals {
  # The control node's EC2 instance (one entry of the for_each in ec2.tf).
  control_node_instance = aws_instance.monitoring_server[local.control_node_key]

  # SSH "jump" through the control node, used to reach the workers.
  jump = "ssh -i ${var.ssh_key_path} -W %h:%p ${local.control_node.user}@${local.control_node_instance.public_ip}"
}

output "vpc_id" {
  description = "ID of the default VPC everything runs in"
  value       = data.aws_vpc.default.id
}

output "app_instance_id" {
  value = local.control_node_instance.id
}

output "app_public_ip" {
  description = "Public IP of the application server (changes if the instance is stopped)"
  value       = local.control_node_instance.public_ip
}

output "app_private_ip" {
  description = "Private IP workers use to reach the metrics API"
  value       = local.control_node_instance.private_ip
}

output "worker_instances" {
  description = "Worker instance IDs and private IPs, keyed by worker name"
  value = {
    for name, w in aws_instance.monitoring_server : name => {
      id         = w.id
      private_ip = w.private_ip
    }
    if name != local.control_node_key
  }
}

output "ssh_commands" {
  description = "SSH to each instance; workers are reached through the app server"
  value = merge(
    { app = "ssh -i ${var.ssh_key_path} ${local.control_node.user}@${local.control_node_instance.public_ip}" },
    {
      for name, w in aws_instance.monitoring_server : name =>
      "ssh -i ${var.ssh_key_path} -o ProxyCommand='${local.jump}' ${local.workers[name].user}@${w.private_ip}"
      if name != local.control_node_key
    }
  )
}
