#!/usr/bin/env bash
# Puts the Shiprocket API login on the live server (/etc/vybd/vybd.env) and restarts the site.
# Values are typed privately, sent over SSH on stdin, and never printed or saved here.
# A webhook token is made up here when you don't type one; it is printed once so you can
# paste it into Shiprocket -> Settings -> API -> Webhooks.
#
#   scripts/set-shiprocket-keys.sh
set -euo pipefail

HOST="${HOST:-ec2-user@13.126.118.64}"
KEY="${KEY:-$HOME/.ssh/vybd.pem}"

read -r -p "Shiprocket API user email: " SR_EMAIL
[[ "$SR_EMAIL" == *@*.* ]] || { echo "That doesn't look like an email." >&2; exit 1; }
read -r -s -p "Shiprocket API user password: " SR_PASSWORD; echo
[[ ${#SR_PASSWORD} -ge 6 ]] || { echo "That password looks too short." >&2; exit 1; }
read -r -s -p "Webhook token (Enter to make a new one, or type 'keep'): " SR_TOKEN; echo
if [[ -z "$SR_TOKEN" ]]; then
  SR_TOKEN=$(openssl rand -hex 24)
  echo "New webhook token (paste it in Shiprocket's webhook settings): $SR_TOKEN"
elif [[ "$SR_TOKEN" == "keep" ]]; then
  SR_TOKEN=""
fi

# Edits the env file in place: replaces each line, or adds it if missing.
read -r -d '' EDIT <<'PY' || true
import re, sys
path = sys.argv[1]
email, password, token = [l.rstrip("\n") for l in sys.stdin.readlines()[:3]]
text = open(path).read()
def put(text, name, value):
    line = name + "=" + value
    if re.search("^" + name + "=", text, re.M):
        return re.sub("^" + name + "=.*$", lambda m: line, text, flags=re.M)
    return text.rstrip("\n") + "\n" + line + "\n"
text = put(text, "SHIPROCKET_EMAIL", email)
text = put(text, "SHIPROCKET_PASSWORD", password)
if token:
    text = put(text, "SHIPROCKET_WEBHOOK_TOKEN", token)
open(path, "w").write(text)
print("Shiprocket login saved on the server.")
PY
PROG=$(printf '%s' "$EDIT" | base64 | tr -d '\n')

if [[ "${DRY_RUN_FILE:-}" ]]; then
  printf '%s\n%s\n%s\n' "$SR_EMAIL" "$SR_PASSWORD" "$SR_TOKEN" | python3 -c "$(printf '%s' "$PROG" | base64 --decode)" "$DRY_RUN_FILE"
  exit 0
fi

printf '%s\n%s\n%s\n' "$SR_EMAIL" "$SR_PASSWORD" "$SR_TOKEN" | ssh -i "$KEY" -o ConnectTimeout=15 "$HOST" \
  "sudo python3 -c \"\$(echo $PROG | base64 -d)\" /etc/vybd/vybd.env && sudo systemctl restart vybd && sleep 4 && curl -s -o /dev/null -w 'Site check: %{http_code}\n' http://127.0.0.1:3000/"

echo "Done. Add the pickup location in Admin -> Settings to turn Shiprocket on."
