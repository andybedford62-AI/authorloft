#!/bin/sh
# Vercel "Ignored Build Step" (vercel.json ignoreCommand).
# Exit 0 = skip the build, exit 1 = build.
#
# Compares against the last commit Vercel deployed on this branch
# (VERCEL_GIT_PREVIOUS_SHA), not just HEAD^. The old HEAD^ check skipped a
# code commit whenever a docs-only commit was pushed on top of it in the same
# push (Dec 3 2026: 29537f0c never built). If the previous SHA is missing or
# not in the shallow clone, build to be safe.

PATHS="src/ prisma/schema.prisma prisma/migrations/ package.json package-lock.json public/ vercel.json next.config.ts next.config.js scripts/"

BASE="$VERCEL_GIT_PREVIOUS_SHA"
if [ -z "$BASE" ] || ! git cat-file -e "$BASE^{commit}" 2>/dev/null; then
  echo "ignore-build: no usable previous deployment SHA ('$BASE'); building."
  exit 1
fi

# shellcheck disable=SC2086
if git diff --quiet "$BASE" HEAD -- $PATHS; then
  echo "ignore-build: no app changes since $BASE; skipping."
  exit 0
fi
echo "ignore-build: app changes since $BASE; building."
exit 1
