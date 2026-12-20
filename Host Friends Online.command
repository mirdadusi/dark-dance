#!/bin/zsh
set -e
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
print 'Dark Dance · Friends playtest'
print 'This shares the game through a temporary Cloudflare address until you stop the host.'
print 'Only the host can create new worlds. Anyone with a full invite can join that world.'
if ! command -v cloudflared >/dev/null; then
  if ! command -v brew >/dev/null; then
    print 'Please install cloudflared from https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/ and try again.'
    exit 1
  fi
  read -q "ok?Install cloudflared with Homebrew and start sharing the game? [y/N] " || exit 0
  print
  brew install cloudflared
fi
exec node server.js --friends --open
