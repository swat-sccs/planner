#!/bin/sh
set -eu

# Cron jobs don't inherit the container environment and the scraper only reads
# a dotenv file, so snapshot the environment into one (escaped for godotenv).
umask 077
awk 'BEGIN {
  for (k in ENVIRON) {
    if (k !~ /^[A-Za-z_][A-Za-z0-9_]*$/) continue
    v = ENVIRON[k]
    gsub(/[\\"$]/, "\\\\&", v)
    gsub(/\n/, "\\n", v)
    printf "%s=\"%s\"\n", k, v
  }
}' >/app/.env
chown scraper:scraper /app/.env

exec cron -f
