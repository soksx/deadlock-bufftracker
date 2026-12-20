#!/usr/bin/env bash
# Works out the next release from the newest vX.Y.Z tag. Prints "previous=" and "version=" lines for GITHUB_OUTPUT;
# without a "version=" line there is nothing to release.
# Usage: next-version.sh [auto|patch|minor|major]
#   auto: only when bufftracker/ changed; minor or major when a commit since then says [minor] or [major].
set -euo pipefail

bump=${1:-auto}
previous=$(git tag --list 'v*' --sort=-v:refname | sed -nE '/^v[0-9]+\.[0-9]+\.[0-9]+$/p' | sed -n 1p)
if [ -z "$previous" ]; then
    echo "No vX.Y.Z tag to count from" >&2
    exit 1
fi
echo "previous=$previous"

# An old run started again must not release old code as the newest version.
if ! git merge-base --is-ancestor "$previous" HEAD; then
    echo "$previous is newer than this commit, nothing to release" >&2
    exit 0
fi

if [ "$bump" = auto ]; then
    if git diff --quiet "$previous" HEAD -- bufftracker; then
        echo "The mod has not changed since $previous, nothing to release" >&2
        exit 0
    fi
    messages=$(git log --format=%B "$previous..HEAD")
    case "$messages" in
        *"[major]"*) bump=major ;;
        *"[minor]"*) bump=minor ;;
        *) bump=patch ;;
    esac
fi

IFS=. read -r major minor patch <<< "${previous#v}"
case "$bump" in
    major) echo "version=v$((major + 1)).0.0" ;;
    minor) echo "version=v$major.$((minor + 1)).0" ;;
    patch) echo "version=v$major.$minor.$((patch + 1))" ;;
    *) echo "Unknown bump: $bump" >&2; exit 1 ;;
esac
