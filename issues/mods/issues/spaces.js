// The space already working on an issue or PR: a PR's head branch, or a branch named
// for the issue (issue-12-…, dev/feat/12, feat/12-…).
import { spaces } from "herdr";

export function spaceFor(item, pr) {
  const issue = new RegExp(`(?:^|/)(?:issue-)?${item.number}(?:$|-)`);
  return spaces().find((s) => s.branch && (pr ? s.branch === item.headRefName : issue.test(s.branch)));
}
