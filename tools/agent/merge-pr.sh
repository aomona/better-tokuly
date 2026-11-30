#!/usr/bin/env bash
# Merges a pull request the way this project does (docs/collaboration.md): marks it ready,
# squash-merges the exact head that was reviewed, and only then deletes its branch.
#   merge-pr.sh <pr> [--sha <reviewed head>] [--merge]
#     --sha    the head the review looked at: refuses when the PR has moved past it (twice on 11/30 a
#              commit pushed during the review was merged unseen)
#     --merge  a merge commit (for fix PRs into a feature branch)
# Fails without touching anything when the PR conflicts or moved since it was read.
set -euo pipefail
pr=$1; shift; method=squash; reviewed=
while [ $# -gt 0 ]; do
  case "$1" in
    --merge) method=merge ;;
    --sha) reviewed=${2:-}; [ -n "$reviewed" ] || { echo "--sha needs the head you reviewed" >&2; exit 2; }; shift ;;
    *) echo "unknown option $1" >&2; exit 2 ;;
  esac
  shift
done
# A commit hash, at least as long as `git log --oneline` prints it: a shorter prefix could match a
# new head by chance.
if [ -n "$reviewed" ]; then
  reviewed=${reviewed,,}
  [[ $reviewed =~ ^[0-9a-f]{7,40}$ ]] || { echo "--sha: give the head you reviewed (7-40 hex characters)" >&2; exit 2; }
fi
repo=fa0311/better-tokuly
read -r state draft mergeable head branch < <(gh pr view "$pr" --repo "$repo" \
  --json state,isDraft,mergeable,headRefOid,headRefName \
  --jq '"\(.state) \(.isDraft) \(.mergeable) \(.headRefOid) \(.headRefName)"')
[ "$state" = OPEN ] || { echo "#$pr is $state" >&2; exit 1; }
if [ -n "$reviewed" ] && [ "${head#"$reviewed"}" = "$head" ]; then
  echo "#$pr moved to ${head:0:8} since the review of ${reviewed:0:8}: look at the new commits first; nothing was changed" >&2
  exit 1
fi
[ "$draft" = true ] && gh pr ready "$pr" --repo "$repo" >/dev/null
for _ in 1 2 3 4 5; do   # GitHub computes mergeability lazily
  [ "$mergeable" != UNKNOWN ] && break
  sleep 3; mergeable=$(gh pr view "$pr" --repo "$repo" --json mergeable --jq .mergeable)
done
[ "$mergeable" = MERGEABLE ] || { echo "#$pr is $mergeable: rebase it first; nothing was changed" >&2; exit 1; }
gh api -X PUT "repos/$repo/pulls/$pr/merge" -f merge_method="$method" -f sha="$head" --jq .message
# Only after a successful merge: stacked PRs move onto main first (GitHub closes a PR whose base
# branch is deleted), then the branch is not needed any more.
for child in $(gh pr list --repo "$repo" --base "$branch" --json number --jq '.[].number'); do
  gh api -X PATCH "repos/$repo/pulls/$child" -f base=main --jq '"#\(.number) now targets \(.base.ref)"'
done
gh api -X DELETE "repos/$repo/git/refs/heads/$branch" >/dev/null 2>&1 || true
git -C "$(git -C "$(dirname "$(readlink -f "$0")")" rev-parse --show-toplevel)" pull -q --ff-only 2>/dev/null || true
echo "merged #$pr ($head) and deleted $branch"
