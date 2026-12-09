#!/usr/bin/env bash
# Builds the store on this machine and ships it to the EC2 server.
#   scripts/deploy-ec2.sh            build, upload, switch, restart
#   scripts/deploy-ec2.sh --env      also upload .env.local as the server's settings (Razorpay keys on the server are kept)
# Needs: the SSH key at $VYBD_KEY (default ~/.ssh/vybd.pem). Stop `npm run dev` first.
set -euo pipefail

HOST="${VYBD_HOST:-ec2-user@13.126.118.64}"
KEY="${VYBD_KEY:-$HOME/.ssh/vybd.pem}"
SHARP_VERSION="$(node -p 'require("./package.json").dependencies.sharp')"
RELEASE="$(date +%Y%m%d-%H%M%S)"
SSH=(ssh -i "$KEY" -o BatchMode=yes "$HOST")
cd "$(dirname "$0")/.."

echo "› Building"
rm -rf .next
BUILD_STANDALONE=1 npm run build >/tmp/vybd-build.log 2>&1 || { tail -40 /tmp/vybd-build.log; exit 1; }

echo "› Assembling bundle"
OUT="$(mktemp -d)/vybd"
cp -R .next/standalone "$OUT"
mkdir -p "$OUT/.next"
cp -R .next/static "$OUT/.next/static"
[ -d public ] && cp -R public "$OUT/public"
rm -f "$OUT"/.env*
# The server is Linux on ARM: swap in sharp's Linux image binaries.
rm -rf "$OUT/node_modules/@img"/sharp-*darwin*
SHARP_TMP="$(mktemp -d)"
npm install --prefix "$SHARP_TMP" --no-save --no-audit --no-fund --os=linux --cpu=arm64 --libc=glibc "sharp@$SHARP_VERSION" >/dev/null
cp -R "$SHARP_TMP/node_modules/@img/"sharp-*linux-arm64* "$OUT/node_modules/@img/"
ls "$OUT/node_modules/@img" | grep -q sharp-linux-arm64 || { echo "sharp for linux-arm64 missing"; exit 1; }

if [ "${1:-}" = "--env" ]; then
  echo "› Uploading settings"
  "${SSH[@]}" 'sudo install -d -m 750 -o root -g vybd /etc/vybd'
  # The server's Razorpay keys (live) are kept: they are set with scripts/set-razorpay-keys.sh,
  # never from this machine's test settings.
  "${SSH[@]}" 'umask 077; grep -v "^RAZORPAY_" > /tmp/vybd.env; sudo grep "^RAZORPAY_" /etc/vybd/vybd.env >> /tmp/vybd.env 2>/dev/null || true; sudo install -m 640 -o root -g vybd /tmp/vybd.env /etc/vybd/vybd.env && rm -f /tmp/vybd.env' < .env.local
  echo "  (kept the server's Razorpay keys)"
fi

echo "› Uploading release $RELEASE"
COPYFILE_DISABLE=1 tar --no-xattrs --no-mac-metadata -C "$(dirname "$OUT")" -czf - vybd | "${SSH[@]}" "sudo mkdir -p /srv/vybd/releases/$RELEASE && sudo tar -xzf - -C /srv/vybd/releases/$RELEASE --strip-components=1"

echo "› Switching and restarting"
"${SSH[@]}" "set -e
  sudo chown -R vybd:vybd /srv/vybd/releases/$RELEASE
  sudo ln -sfn /srv/vybd/releases/$RELEASE /srv/vybd/current
  sudo systemctl restart vybd
  # Keep the last 3 releases.
  ls -1dt /srv/vybd/releases/* | tail -n +4 | xargs -r sudo rm -rf
  for i in \$(seq 1 30); do curl -sf -o /dev/null http://127.0.0.1:3000/ && break; sleep 1; done
  curl -s -o /dev/null -w '  app check: %{http_code}\n' http://127.0.0.1:3000/"
echo "✓ Live at https://vybd.shop/"
