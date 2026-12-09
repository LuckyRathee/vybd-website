#!/usr/bin/env bash
# Puts Razorpay keys on the live server (/etc/vybd/vybd.env) and restarts the site.
# Values are typed privately, sent over SSH on stdin, and never printed or saved here.
#
#   scripts/set-razorpay-keys.sh
set -euo pipefail

HOST="${HOST:-ec2-user@13.126.118.64}"
KEY="${KEY:-$HOME/.ssh/vybd.pem}"

read -r -p "Razorpay Key ID (rzp_live_…): " KEY_ID
case "$KEY_ID" in
  rzp_live_*) ;;
  rzp_test_*) read -r -p "That is a TEST key. Use it anyway? [y/N] " ok; [[ "$ok" == [yY] ]] || exit 1 ;;
  *) echo "A Key ID starts with rzp_live_ or rzp_test_." >&2; exit 1 ;;
esac
read -r -s -p "Razorpay Key Secret: " KEY_SECRET; echo
[[ ${#KEY_SECRET} -ge 16 ]] || { echo "That secret looks too short." >&2; exit 1; }
read -r -s -p "Webhook secret (Enter to keep the current one): " HOOK_SECRET; echo

# Edits the env file in place: replaces each line, or adds it if missing.
read -r -d '' EDIT <<'PY' || true
import re, sys
path = sys.argv[1]
key_id, secret, hook = [l.rstrip("\n") for l in sys.stdin.readlines()[:3]]
text = open(path).read()
def put(text, name, value):
    line = name + "=" + value
    if re.search("^" + name + "=", text, re.M):
        return re.sub("^" + name + "=.*$", lambda m: line, text, flags=re.M)
    return text.rstrip("\n") + "\n" + line + "\n"
text = put(text, "RAZORPAY_KEY_ID", key_id)
text = put(text, "RAZORPAY_KEY_SECRET", secret)
if hook:
    text = put(text, "RAZORPAY_WEBHOOK_SECRET", hook)
open(path, "w").write(text)
print("Keys saved on the server.")
PY
PROG=$(printf '%s' "$EDIT" | base64 | tr -d '\n')

if [[ "${DRY_RUN_FILE:-}" ]]; then
  printf '%s\n%s\n%s\n' "$KEY_ID" "$KEY_SECRET" "$HOOK_SECRET" | python3 -c "$(printf '%s' "$PROG" | base64 --decode)" "$DRY_RUN_FILE"
  exit 0
fi

printf '%s\n%s\n%s\n' "$KEY_ID" "$KEY_SECRET" "$HOOK_SECRET" | ssh -i "$KEY" -o ConnectTimeout=15 "$HOST" \
  "sudo python3 -c \"\$(echo $PROG | base64 -d)\" /etc/vybd/vybd.env && sudo systemctl restart vybd && sleep 4 && curl -s -o /dev/null -w 'Site check: %{http_code}\n' http://127.0.0.1:3000/"

echo "Done. Live payments use these keys from now on."
