// Identidades sintéticas. Las mismas personas aparecen en las tres actividades.
export function reportFixture() {
  const ids = Array.from({ length: 20 }, (_, i) => 100 + i);
  const readAt = new Date().toISOString();
  return {
    async catalog() {
      return { activities: [{ cmid: 51941, supported: true, id: 9001 }] };
    },
    async snapshot(_id, _course, observe) {
      observe(ids);
      return {
        courseId: 4377,
        activity: { cmid: 51941 },
        readAt,
        students: ids.map((_, i) => ({
          state: 'pendientes', bookGrade: i === 0 ? 0 : i === 1 ? null : i === 2 ? undefined : 8,
        })),
      };
    },
    async unitActivity(kind, observe) {
      const forum = kind === 'foro';
      observe(forum ? ids.slice(1) : ids);
      observe(ids);
      return {
        readAt,
        issues: [],
        instance: forum ? 9002 : 9003,
        grades: [{ itemnumber: forum ? 1 : 0, count: 20 }],
        counts: forum
          ? { participants: 19, interventions: 40 }
          : { started: 20, attempts: 20, finished: 20, inprogress: 0 },
      };
    },
  };
}

export function gradebookFixture() {
  const reader = reportFixture();
  const original = reader.snapshot;
  reader.snapshot = async (...args) => {
    const data = await original(...args);
    data.students = data.students.map((_, i) => ({
      name: 'Nombre reservado', registration: 'DEMO-' + i,
      state: i ? 'pendientes' : 'calificadas', bookGrade: i === 1 ? 0 : 8,
    }));
    return data;
  };
  return reader;
}
