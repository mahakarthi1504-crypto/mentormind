// Transparent scoring rules. Every score = average of points for the answers linked to that area.
// These are simple indicators from 15 answers, not a validated psychological test.
export const CATS = [
  ['problemSolving', 'Problem solving'], ['confidence', 'Confidence'], ['communication', 'Communication'],
  ['motivation', 'Motivation'], ['goalClarity', 'Goal clarity'], ['stress', 'Stress management'],
  ['emotional', 'Emotional intelligence'], ['adaptability', 'Adaptability']
];

// RULES[question number] = [[area, points for option 1..4], ...]
const RULES = {
  1: [['problemSolving', [70, 70, 85, 40]]],
  3: [['communication', [90, 70, 65, 45]], ['confidence', [90, 65, 60, 45]]],
  4: [['communication', [85, 80, 35, 45]]],
  5: [['motivation', [60, 95, 70, 85]]],
  6: [['confidence', [100, 70, 45, 20]]],
  7: [['problemSolving', [85, 90, 60, 65]]],
  8: [['problemSolving', [90, 85, 65, 70]], ['motivation', [85, 80, 60, 65]]],
  10: [['goalClarity', [100, 70, 40, 20]]],
  11: [['stress', [90, 80, 70, 30]]],
  12: [['emotional', [90, 90, 70, 40]]],
  14: [['adaptability', [95, 75, 45, 35]], ['stress', [85, 70, 40, 35]]]
};

const LEARN = { 1: ['listening', 'listening', 'visual', 'reading'], 2: ['visual', 'listening', 'reading', 'practical'],
  3: ['listening', 'reading', 'visual', 'listening'], 7: ['reading', 'practical', 'listening', 'visual'],
  9: ['practical', 'practical', 'visual', 'listening'] };
const COMM = { 3: ['large', 'one', 'small', 'one'], 4: ['small', 'small', 'one', 'one'],
  6: ['large', 'small', 'small', 'one'], 13: ['one', 'large', 'small', 'small'] };

export const LEARN_LABEL = { visual: 'Visual learning', practical: 'Practical learning', reading: 'Reading / writing', listening: 'Listening' };
export const COMM_LABEL = { one: 'One-on-one', small: 'Small group', large: 'Large group' };
const CAREER = ['science and research', 'technology and computing', 'arts, media and design', 'teaching, social work and leadership'];
const PERSONALITY = ['calm and thoughtful', 'energetic and outgoing', 'a careful planner', 'creative and curious'];
const DEV = ['communication', 'confidence', 'study skills', 'goal setting'];
const LREC = {
  visual: 'Use diagrams, videos and worked examples while teaching.',
  practical: 'Use hands-on activities and real-life examples.',
  reading: 'Share notes and short reading tasks; ask for written summaries.',
  listening: 'Explain aloud and use discussions and question-answer time.'
};

const avg = function (a) { return a.length ? Math.round(a.reduce(function (x, y) { return x + y; }, 0) / a.length) : null; };

function tally(map, weights, answers, keys) {
  const t = {}; let total = 0;
  keys.forEach(function (k) { t[k] = 0; });
  Object.keys(map).forEach(function (q) {
    const tag = map[q][answers[q - 1]];
    const w = (weights && weights[q]) || 1;
    if (tag) { t[tag] += w; total += w; }
  });
  keys.forEach(function (k) { t[k] = total ? Math.round(t[k] / total * 100) : 0; });
  return t;
}
const top = function (obj) { return Object.keys(obj).sort(function (a, b) { return obj[b] - obj[a]; })[0]; };

export function analyze(answers, name) {
  const pts = {};
  CATS.forEach(function (c) { pts[c[0]] = []; });
  Object.keys(RULES).forEach(function (q) {
    RULES[q].forEach(function (r) {
      const p = r[1][answers[q - 1]];
      if (p !== undefined) pts[r[0]].push(p);
    });
  });
  const scores = {};
  CATS.forEach(function (c) { scores[c[0]] = avg(pts[c[0]]); });
  const valid = CATS.map(function (c) { return scores[c[0]]; }).filter(function (v) { return v !== null; });
  const overall = avg(valid);

  const learning = tally(LEARN, { 2: 2 }, answers, Object.keys(LEARN_LABEL));
  const comm = tally(COMM, null, answers, Object.keys(COMM_LABEL));
  const topLearn = top(learning), topComm = top(comm);
  const career = CAREER[answers[8]] || '', personality = PERSONALITY[answers[12]] || '', dev = DEV[answers[14]] || '';

  const strongest = CATS.filter(function (c) { return scores[c[0]] !== null; })
    .sort(function (a, b) { return scores[b[0]] - scores[a[0]]; })[0];
  const insight = name + ' learns best through ' + LEARN_LABEL[topLearn].toLowerCase() + ' and shows the strongest indicator in ' +
    strongest[1].toLowerCase() + '. Describes self as ' + personality + ' and is most comfortable in ' +
    COMM_LABEL[topComm].toLowerCase() + ' communication. Would like to improve ' + dev + '. Interest area: ' + career + '.';

  const low = function (k) { return scores[k] !== null && scores[k] < 60; };
  const recs = [];
  if (low('confidence')) recs.push('Give safe chances to speak: first one-on-one, then in a small group. Praise effort.');
  if (low('communication')) recs.push('Start with short speaking tasks in a comfortable setting.');
  if (low('motivation')) recs.push('Connect tasks to the student\'s own goals and interests.');
  if (low('goalClarity')) recs.push('Hold a career-awareness chat and set one small short-term goal.');
  if (low('stress')) recs.push('Teach simple planning for deadlines and check in before exams.');
  if (low('problemSolving')) recs.push('Practise breaking problems into steps with worked examples.');
  if (low('emotional')) recs.push('Use group activities that build empathy and teamwork.');
  recs.push(LREC[topLearn]);
  if (career) recs.push('Start a career-awareness conversation about ' + career + '.');

  return { scores: scores, overall: overall, learning: learning, comm: comm, career: career,
           personality: personality, dev: dev, insight: insight, recs: recs.slice(0, 6) };
}
