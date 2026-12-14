// Volumen de lectores aislados. No usa Firestore ni emite solicitudes de red.
import assert from 'node:assert/strict';
import { courseFixture } from '../fixtures/course-evidence.mjs';
import { readCourseEvidence } from '../../preview/functions/moodle/course-evidence.mjs';
import { size } from './lector.mjs';
import { distribution } from './metricas.mjs';

const methods = {};
const times = [];
let bytes = 0,
  review = 0,
  peakRSS = 0,
  peakHeap = 0,
  activities = 0,
  people = 0;
const courses = 450,
  units = 7;
const start = performance.now();
for (let courseId = 1; courseId <= courses; courseId++) {
  const students = size(courseId);
  const { options, calls } = courseFixture({ courseId, units, students });
  const begin = performance.now();
  const result = await readCourseEvidence(options);
  times.push(Math.round((performance.now() - begin) * 100) / 100);
  const { rss, heapUsed } = process.memoryUsage();
  peakRSS = Math.max(rss, peakRSS);
  peakHeap = Math.max(heapUsed, peakHeap);
  assert.equal(result.status, 'disponible');
  assert.equal(result.activities.length, 3 * units);
  const keys = new Set();
  for (const row of result.activities) {
    const key = [row.courseId, row.kind, row.instance].join('/');
    assert.ok(!keys.has(key));
    keys.add(key);
    if (row.kind === 'tarea') assert.equal(row.pairs.length, students);
    else {
      assert.equal(row.pending, null);
      assert.equal(row.grade.count, 2);
      if (row.kind === 'foro') assert.equal(row.counts.replies, 1);
      else {
        assert.equal(row.counts.attempts, 3 * students);
        assert.equal(row.manual, 1);
      }
    }
  }
  activities += result.activities.length;
  people += students;
  for (const [method, n] of Object.entries(calls.methods))
    methods[method] = (methods[method] ?? 0) + n;
  bytes += calls.bytes;
  review += calls.review;
}
assert.equal(methods.mod_quiz_get_user_attempts, people * units);
assert.equal(review, 2 * people * units);
console.log(
  JSON.stringify(
    {
      courses,
      units,
      activities,
      people,
      methods,
      bytes,
      syntheticReviews: review,
      elapsedMs: Math.round(performance.now() - start),
      perCourseMs: distribution(times),
      peakRSS,
      peakHeap,
    },
    null,
    2,
  ),
);
