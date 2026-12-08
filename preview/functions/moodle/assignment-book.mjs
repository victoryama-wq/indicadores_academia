// A missing key means unverified. Only an explicit null on the exact visible item
// confirms that this student's grade is absent. A numeric zero is a recorded grade.
export function assignmentGrades(blocks, courseId, activity) {
  const grades = new Map();
  const seen = new Set();
  for (const block of blocks ?? []) {
    if (block?.courseid !== courseId || !Number.isSafeInteger(block.userid)) continue;
    if (seen.has(block.userid)) {
      grades.delete(block.userid);
      continue;
    }
    seen.add(block.userid);
    const items = Array.isArray(block.gradeitems) ? block.gradeitems.filter(i =>
      i?.itemtype === 'mod' && i.itemmodule === 'assign' && i.iteminstance === activity.id &&
      i.cmid === activity.cmid && i.itemnumber === 0 && !i.outcomeid
    ) : [];
    if (items.length !== 1) continue;
    const [item] = items;
    if ([item.gradeishidden, item.gradehiddenbydate, item.gradeneedsupdate]
        .some(flag => flag !== false && flag !== 0)) continue;
    if (item.graderaw === null || Number.isFinite(item.graderaw)) grades.set(block.userid, item.graderaw);
  }
  return grades;
}

export function deliveryDetails(students) {
  return students.filter(row => row.state === 'pendientes' || row.state === 'calificadas' || row.received)
    .map(({state, bookGrade}) => ({state, bookGrade}));
}
