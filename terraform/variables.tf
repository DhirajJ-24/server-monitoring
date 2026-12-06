variable "aws_region" {
  description = "The AWS region to deploy resources in"
  type        = string
  default     = "ap-south-1"
}

variable "project_name" {
  description = "The name of the project"
  type        = string
  default     = "server-monitoring"
}

variable "env" {
  description = "Environment name (dev, prod, ...) used in resource names and tags"
  type        = string
  default     = "dev"
}

variable "volume_size" {
  description = "Default root volume in GB (used when an instance doesn't set its own volume_size)"
  type        = number
  default     = 8
}

variable "ssh_key_path" {
  description = "Path to the SSH private key"
  type        = string
  default     = "/Users/bobby/Documents/server-monitoring/terraform/monitor-ssh-key"
}

variable "allowed_web_cidrs" {
  description = "CIDR blocks allowed to reach the application server on HTTP/HTTPS"
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "allowed_ssh_cidrs" {
  description = "CIDR blocks allowed to SSH into the application server (workers are only reachable through it)"
  type        = list(string)
  default     = ["0.0.0.0/0"]
}

variable "api_port" {
  description = "Port the FastAPI backend listens on; workers send metrics to it"
  type        = number
  default     = 8000
}

variable "instances" {
  description = "EC2 instances to create, keyed by name: control_node plus the workers"
  type = map(object({
    instance_type = string
    ami           = string
    os_family     = string
    user          = string
    volume_size   = optional(number) # GB; falls back to var.volume_size when not set
  }))
  default = {
    "control_node" = {
      instance_type = "t3.small"
      ami           = "ami-0cd977c8141478382"
      os_family     = "ubuntu"
      user          = "ubuntu"
      volume_size   = 12 # extra room for nginx, FastAPI, Ansible, logs
    }
    "worker-ubuntu" = {
      ami           = "ami-0cd977c8141478382"
      user          = "ubuntu"
      os_family     = "ubuntu"
      instance_type = "t3.micro"
    }
    "worker-amazon" = {
      ami           = "ami-0fc046003f946a104"
      user          = "ec2-user"
      os_family     = "amazon"
      instance_type = "t3.micro"
    }
  }
}