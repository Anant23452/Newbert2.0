const Profile = require("../Models/Profile");
const User = require("../Models/User");
const { normalizePrivacy } = require("../services/publicProfileService");
const { normalizeDailyItem } = require("../services/activityAggregationService");
const { getKolkataToday, previousKolkataDay } = require("../utils/dateNormalization");

function scores(profile, start, end) {
  const visible = normalizePrivacy(profile.privacy, profile.visibility).sections;
  const dates = new Set(), problems = new Set();
  let github = 0;
  for (const item of profile.activityCalendar || []) {
    const day = normalizeDailyItem(item);
    if (!day.date || day.date < start || day.date > end) continue;
    const commits = visible.github ? Math.max(0, day.githubCommits || 0) : 0;
    const accepted = visible.leetcode ? day.leetcodeAcceptedProblems || [] : [];
    github += commits;
    for (const slug of accepted) if (slug) problems.add(slug);
    if (commits || accepted.length || (visible.leetcode && day.leetcodeAccepted > 0)) dates.add(day.date);
  }
  let run = 0, streak = 0, prev;
  if (visible.streakStats) for (const date of [...dates].sort()) {
    run = prev === previousKolkataDay(date) ? run + 1 : 1;
    streak = Math.max(streak, run);
    prev = date;
  }
  return { github, streak, leetcode: problems.size };
}

async function collegeBoard(userId, period) {
  const owner = await Profile.findOne({ userId }).select("collegeId collegeName college").lean();
  const end = getKolkataToday();
  let monday = end;
  for (let i = (new Date(end).getUTCDay() + 6) % 7; i > 0; i--) monday = previousKolkataDay(monday);
  const ranges = new Map([["today",end],["week",monday],["month",end.slice(0,7)+"-01"],["year",end.slice(0,4)+"-01-01"]]);
  const start = ranges.get(period) || monday;
  const board = { college: owner?.collegeName || owner?.college || "", start, end };
  const profiles = owner?.collegeId ? await Profile.find({collegeId:owner.collegeId})
    .select("userId privacy visibility activityCalendar").lean() : [];
  const entries = profiles.filter(canJoinPublicLeaderboard).map(p => ({
    id:String(p.userId), ...scores(p,start,end)
  }));
  const users = await User.find({_id:{$in:entries.map(e=>e.id)}}).select("name").lean();
  const names = new Map(users.map(u=>[String(u._id),u.name]));
  for (const metric of ["streak","github","leetcode"]) {
    const ranked = entries.filter(e=>names.has(e.id) && e[metric]>0)
      .sort((a,b)=>b[metric]-a[metric] || a.id.localeCompare(b.id));
    board[metric] = ranked.slice(0,10).map((e,i)=>({
      id:e.id,name:names.get(e.id),score:e[metric],rank:i+1,me:e.id===String(userId)
    }));
    if(metric==="streak") board.myRank=ranked.findIndex(e=>e.id===String(userId))+1 || null;
  }
  return board;
}
exports.scores = scores;
const { getLeaderboard, canJoinPublicLeaderboard } = require("../services/leaderboardService");
exports.list = async (req, res, next) => {
  try {
    if (req.query.view === "college-top") return res.json(await collegeBoard(req.auth.id, req.query.period));
    const scope = req.query.scope === "college" ? "college" : "global";
    res.json(
      await getLeaderboard({
        userId: req.auth.id,
        scope,
        search: String(req.query.search || "").trim(),
        leetcodeRange: String(req.query.leetcodeRange || "7d"),
        githubRange: String(req.query.githubRange || "7d"),
      })
    );
  } catch (error) {
    next(error);
  }
};
