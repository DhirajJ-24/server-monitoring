locals {
  inventory = { for name, inst in aws_instance.monitoring_server : name => {
    public_ip  = inst.public_ip
    private_ip = inst.private_ip
    user       = var.instances[name].user
    os_family  = var.instances[name].os_family
  } }

  # Same rule as main.tf: the control node is local.control_node_key, everything else is a worker.
  control_hosts       = { for name, inst in local.inventory : name => inst if name == local.control_node_key }
  ubuntu_worker_hosts = { for name, inst in local.inventory : name => inst if name != local.control_node_key && inst.os_family == "ubuntu" }
  amazon_hosts        = { for name, inst in local.inventory : name => inst if name != local.control_node_key && inst.os_family == "amazon" }
}

# Teaching inventory — used FROM the control node.
# Control node manages itself locally and reaches workers over PRIVATE IPs.
resource "local_file" "ansible_inventory" {
  content = templatefile("${path.module}/templates/inventory.tpl", {
    # Key path ON the control node (this inventory runs there, not on the laptop).
    ssh_key_path   = "~/.ssh/monitor-ssh-key"
    control        = local.control_hosts
    ubuntu_workers = local.ubuntu_worker_hosts
    amazon         = local.amazon_hosts
    # Workers send metrics to the API on the control node's private IP.
    api_host = local.inventory[local.control_node_key].private_ip
  })

  filename        = "${path.module}/../ansible/inventories/hosts.ini"
  file_permission = "0644"
}

# The laptop-side bootstrap inventory is no longer generated here: it is the
# dynamic ansible/inventories/bootstrap.aws_ec2.yml, which asks AWS for the
# control node's current public IP on every run.
