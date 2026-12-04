resource "aws_key_pair" "monitor" {
  key_name   = "${var.env}-monitor-ssh-key"
  public_key = file("${path.module}/monitor-ssh-key.pub")
  tags = {
    Environment = var.env
  }
}

resource "aws_instance" "monitoring_server" {
  for_each = var.instances

  ami           = each.value.ami
  instance_type = each.value.instance_type
  key_name      = aws_key_pair.monitor.key_name
  # Security groups come from security_groups.tf:
  # control_node gets the app group, every other instance gets the worker group.
  vpc_security_group_ids = [
    each.key == "control_node" ? aws_security_group.app.id : aws_security_group.worker.id
  ]
  associate_public_ip_address = true

  root_block_device {
    volume_size = coalesce(each.value.volume_size, var.volume_size)
    volume_type = "gp3"
  }

  tags = {
    Name        = "${each.key}-server"
    OSFamily    = each.value.os_family
    ManagedBy   = "Terraform"
    project     = "Server Monitoring"
    Environment = var.env
  }
  depends_on = [aws_key_pair.monitor]

}
