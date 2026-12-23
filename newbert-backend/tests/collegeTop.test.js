const test = require("node:test");
const assert = require("node:assert/strict");
const {scores} = require("../Controllers/leaderboardController");
const activityCalendar = ["2026-01-01","2026-01-02","2026-01-04"].map(date=>({
  date, githubCommits:2, leetcodeAcceptedProblems:["same"]
}));
test("streak ends at a gap, commits add, accepted problem IDs count once",()=>{
  assert.deepEqual(scores({activityCalendar},"2026-01-01","2026-01-04"),{github:6,leetcode:1,streak:2});
});
test("period edges are inclusive and private activity is excluded",()=>{
  assert.deepEqual(scores({activityCalendar,privacy:{sections:{github:false,streakStats:false}}},"2026-01-02","2026-01-02"),{github:0,leetcode:1,streak:0});
  assert.deepEqual(scores({activityCalendar},"2026-01-03","2026-01-03"),{github:0,leetcode:0,streak:0});
});
