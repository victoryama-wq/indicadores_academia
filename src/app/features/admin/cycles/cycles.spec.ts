import { TestBed } from '@angular/core/testing';
import { CycleCatalog } from '../../../core/institutional/cycle-catalog';
import { Cycles } from './cycles';

const row = { id: 'p02', name: '27-2', state: 'enabled', revision: 1, reopenForMs: 0 };
const failure = 'No se pudo recuperar el estado de los ciclos.';
const unavailable = () => new Response(null, { status: 503 });
const profile = (id: string) => Response.json({ cycles: [{ id, name: id }] });

// El transporte permite entregar respuestas incluso si ya se solicitó la cancelación.
function pendingResponse() {
  let deliver!: (response: Response) => void;
  const pending = new Promise<Response>((resolve) => (deliver = resolve));
  return { pending, deliver };
}

async function setup() {
  const api = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json([row]))
    .mockResolvedValueOnce(profile('p02'));
  vi.stubGlobal('fetch', api);
  const fixture = TestBed.createComponent(Cycles);
  const catalog = TestBed.inject(CycleCatalog);
  await vi.waitFor(() => expect(catalog.current()).toBe('p02'));
  const view: HTMLElement = fixture.nativeElement;
  return { api, fixture, catalog, cycles: fixture.componentInstance, view };
}

describe('Vigencia de consultas de Ciclos', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('descarta el 503 anterior al volver a la pestaña con una lectura correcta', async () => {
    const { api, fixture, cycles, view, catalog } = await setup();
    const old = pendingResponse();
    api
      .mockReturnValueOnce(old.pending)
      .mockResolvedValueOnce(Response.json([row]))
      .mockResolvedValueOnce(profile('27-3'));
    const first = cycles.load();
    cycles.onVisibilityChange();
    await vi.waitFor(() => expect(catalog.current()).toBe('27-3'));
    old.deliver(unavailable());
    await first;
    await fixture.whenStable();
    expect(view.textContent).toContain('27-2 · Habilitado');
    expect(view.querySelector('[role="status"]')?.textContent).toBe('');
  });

  it('conserva filas y error vigente frente al éxito antiguo y limpia el aviso al recuperar', async () => {
    const { api, cycles } = await setup();
    const previous = cycles.rows();
    const old = pendingResponse();
    api.mockReturnValueOnce(old.pending).mockResolvedValueOnce(unavailable());
    const first = cycles.load();
    await cycles.load();
    old.deliver(Response.json([]));
    await first;
    expect(cycles.rows()).toBe(previous);
    expect(cycles.message()).toBe(failure);
    expect(api).toHaveBeenCalledTimes(4);

    api.mockResolvedValueOnce(Response.json([row])).mockResolvedValueOnce(profile('p02'));
    await cycles.load();
    expect(cycles.message()).toBe('');
  });

  for (const result of ['éxito', 'error']) {
    it('ignora el ' + result + ' tardío del perfil de una consulta reemplazada', async () => {
      const { api, cycles, catalog } = await setup();
      const old = pendingResponse();
      api.mockResolvedValueOnce(Response.json([row])).mockReturnValueOnce(old.pending);
      const first = cycles.load();
      await vi.waitFor(() =>
        expect(api).toHaveBeenLastCalledWith('/api/perfil', expect.anything()),
      );
      api.mockResolvedValueOnce(Response.json([row])).mockResolvedValueOnce(profile('27-3'));
      await cycles.load();
      old.deliver(result === 'éxito' ? profile('p01') : unavailable());
      await first;
      expect(catalog.current()).toBe('27-3');
      expect(cycles.message()).toBe('');
    });
  }

  it('conserva el mensaje de una operación al actualizar estados', async () => {
    const { api, cycles } = await setup();
    api
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(Response.json([row]))
      .mockResolvedValueOnce(profile('p02'));
    await cycles.change('create', '27-3', 0);
    expect(cycles.message()).toBe('Cambio de ciclo registrado.');
    expect(cycles.busy()).toBe(false);
  });

  it('no publica un error de lectura después de abandonar la vista', async () => {
    const { api, cycles, fixture } = await setup();
    const old = pendingResponse();
    api.mockReturnValueOnce(old.pending);
    const first = cycles.load();
    fixture.destroy();
    old.deliver(unavailable());
    await first;
    expect(cycles.message()).toBe('');
  });

  it('no cambia el catálogo compartido después de destruir el componente', async () => {
    const { api, cycles, fixture, catalog } = await setup();
    const old = pendingResponse();
    api.mockResolvedValueOnce(Response.json([row])).mockReturnValueOnce(old.pending);
    const first = cycles.load();
    await vi.waitFor(() => expect(api).toHaveBeenLastCalledWith('/api/perfil', expect.anything()));
    fixture.destroy();
    old.deliver(profile('p01'));
    await first;
    expect(catalog.current()).toBe('p02');
  });

  it('descarta la vista previa pendiente al salir', async () => {
    const { api, cycles, fixture } = await setup();
    const old = pendingResponse();
    api.mockReturnValueOnce(old.pending);
    const preview = cycles.preview(row.id);
    fixture.destroy();
    old.deliver(Response.json({ counts: {}, revision: 1 }));
    await preview;
    expect(cycles.proposal()).toBeNull();
  });

  it('no vuelve a consultar ni anuncia una escritura finalizada fuera de la pantalla', async () => {
    const { api, cycles, fixture } = await setup();
    const old = pendingResponse();
    api.mockReturnValueOnce(old.pending);
    const change = cycles.change('create', '27-3', 0);
    fixture.destroy();
    old.deliver(new Response(null, { status: 204 }));
    await change;
    expect(api).toHaveBeenCalledTimes(3);
    expect(cycles.message()).toBe('');
  });
});

describe('Edición del periodo de creación', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('conserva el periodo y separa errores del servicio de errores de campo', async () => {
    const { api, cycles, fixture, view } = await setup();
    cycles.editPeriod('27-3');
    api
      .mockResolvedValueOnce(Response.json({ error: 'Servicio no disponible' }, { status: 503 }))
      .mockResolvedValueOnce(Response.json([row]))
      .mockResolvedValueOnce(profile('p02'));
    await cycles.change('create', '27-3', 0);
    await fixture.whenStable();
    expect(view.querySelector('input')?.value).toBe('27-3');
    expect(view.querySelector('input')?.hasAttribute('aria-invalid')).toBe(false);
    expect(cycles.message()).toBe('Servicio no disponible');
  });

  for (const status of [204, 400]) {
    it('respeta la edición nueva tras HTTP ' + status + ' y evita un segundo envío', async () => {
      const { api, cycles } = await setup();
      const old = pendingResponse();
      api
        .mockReturnValueOnce(old.pending)
        .mockResolvedValueOnce(Response.json([row]))
        .mockResolvedValueOnce(profile('p02'));
      cycles.editPeriod('27-3');
      const pending = cycles.change('create', '27-3', 0);
      await cycles.change('create', '27-3', 0);
      cycles.editPeriod('28-1');
      old.deliver(
        status === 204
          ? new Response(null, { status })
          : Response.json({ error: 'Indica el periodo institucional AA-N.' }, { status }),
      );
      await pending;
      expect(cycles.name()).toBe('28-1');
      expect(cycles.periodError()).toBe('');
      expect(api.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1);
    });
  }
});
