// Edición explícita para las ofertas sintéticas de Firestore emulado.
export function demoEdition({ cycle, spaiVersion, rows }) {
  const version = 'catálogo ficticio';
  return {
    cycle,
    spaiVersion,
    version,
    proofs: rows.map((row) => ({
      cycle,
      version,
      locator: row.numero,
      academic: true,
      reference: 'constancia de prueba',
      row: row.fila,
      materia: row.materia,
      program: row.carrera,
      plan: 'demo',
      regime: 'meturs',
      level: 'licenciatura',
      source: {
        program: row.carrera,
        plan: 'demo',
        sheet: 'Demo',
        row: row.fila,
        key: 'DEMO-' + row.fila,
        subjectId: 'demo/' + row.fila,
        title: row.materia,
        level: 'licenciatura',
        status: 'Finalizado',
      },
    })),
  };
}
