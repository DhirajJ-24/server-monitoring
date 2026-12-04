# Application server -----------------------------------------------------------
# Public entry point: web traffic, admin SSH, and the jump host to the workers.

resource "aws_security_group" "app" {
  name        = "${local.name_prefix}-app-sg"
  description = "Application server: web, admin SSH, metrics API from workers"
  vpc_id      = data.aws_vpc.default.id

  tags = { Name = "${local.name_prefix}-app-sg" }
}

resource "aws_vpc_security_group_ingress_rule" "app_http" {
  for_each = toset(var.allowed_web_cidrs)

  security_group_id = aws_security_group.app.id
  description       = "HTTP"
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
  cidr_ipv4         = each.value
}

resource "aws_vpc_security_group_ingress_rule" "app_https" {
  for_each = toset(var.allowed_web_cidrs)

  security_group_id = aws_security_group.app.id
  description       = "HTTPS"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
  cidr_ipv4         = each.value
}

resource "aws_vpc_security_group_ingress_rule" "app_ssh" {
  security_group_id = aws_security_group.app.id
  description       = "SSH from anywhere (dev only: restrict to your IP later)"
  ip_protocol       = "tcp"
  from_port         = 22
  to_port           = 22
  cidr_ipv4         = "0.0.0.0/0"
}

resource "aws_vpc_security_group_ingress_rule" "app_api_from_workers" {
  security_group_id            = aws_security_group.app.id
  description                  = "Metrics API from monitoring workers"
  ip_protocol                  = "tcp"
  from_port                    = var.api_port
  to_port                      = var.api_port
  referenced_security_group_id = aws_security_group.worker.id
}

resource "aws_vpc_security_group_egress_rule" "app_all" {
  security_group_id = aws_security_group.app.id
  description       = "All outbound"
  ip_protocol       = "-1"
  cidr_ipv4         = "0.0.0.0/0"
}

# Workers ----------------------------------------------------------------------
# SSH only from the application server (jump host), nothing else.

resource "aws_security_group" "worker" {
  name        = "${local.name_prefix}-worker-sg"
  description = "Monitoring workers: SSH from the app server only"
  vpc_id      = data.aws_vpc.default.id

  tags = { Name = "${local.name_prefix}-worker-sg" }
}

resource "aws_vpc_security_group_ingress_rule" "worker_ssh_from_app" {
  security_group_id            = aws_security_group.worker.id
  description                  = "SSH from the app server (jump host)"
  ip_protocol                  = "tcp"
  from_port                    = 22
  to_port                      = 22
  referenced_security_group_id = aws_security_group.app.id
}

resource "aws_vpc_security_group_egress_rule" "worker_all" {
  security_group_id = aws_security_group.worker.id
  description       = "All outbound"
  ip_protocol       = "-1"
  cidr_ipv4         = "0.0.0.0/0"
}
