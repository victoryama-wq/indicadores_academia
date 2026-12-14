import { TestBed } from '@angular/core/testing';
import {
  after,
  before,
  create,
  transfer,
} from '../../../../../scripts/fixtures/directory-contract.mjs';
import { ENABLED_CYCLES } from '../../../core/institutional/cycle-catalog';
import { Directory } from './directory';

describe('Contrato de Usuarios y carreras', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('distingue una lectura fallida de una ficha preparada sin ciclo habilitado', async () => {
    const api = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ users: [], careers: [], history: [] }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        Response.json({ users: [before.users[1]], careers: [], history: before.history }),
      );
    vi.stubGlobal('fetch', api);
    const fixture = TestBed.createComponent(Directory);
    const editor = fixture.componentInstance;
    await vi.waitFor(() => expect(editor.failed()).toBe(true));
    expect(editor.ready()).toBe(false);
    await editor.load();
    expect(editor.ready()).toBe(true);
    editor.edit();
    editor.updatePerson({ email: create.email });
    await editor.savePerson();
    expect(JSON.parse(String(api.mock.calls[2][1]?.body))).toEqual(create);
    expect(editor.offerToConfirm()).toBeNull();
    expect(editor.filtered()[0].accessStatus).toBe('Preparada sin carreras');
  });

  it('lee la ficha anterior y emite las dos revisiones del relevo con baja', async () => {
    const api = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(before))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(Response.json(after))
      .mockResolvedValueOnce(Response.json({ users: [], careers: [], history: after.history }));
    vi.stubGlobal('fetch', api);
    TestBed.configureTestingModule({
      providers: [{ provide: ENABLED_CYCLES, useValue: [{ id: 'p02', name: '27-2' }] }],
    });
    const fixture = TestBed.createComponent(Directory);
    const editor = fixture.componentInstance;
    const view: HTMLElement = fixture.nativeElement;
    await vi.waitFor(() => expect(editor.ready()).toBe(true));
    expect(api.mock.calls[0][0]).toBe('/api/sistemas/directorio?vista=usuarios&periodo=p02');
    expect(editor.offerToConfirm()).toBeNull();
    expect(editor.filtered().map((u) => u.email)).toContain(create.email);
    editor.edit(editor.data().users[0]);
    editor.target.set(create.email);
    editor.select('LAF', true);
    editor.deactivate.set(true);
    expect(editor.remaining()).toEqual([]);
    expect(editor.resulting()).toEqual(['LAF']);
    await editor.transfer();
    const [url, request] = api.mock.calls[1];
    expect(url).toBe('/api/sistemas/directorio');
    expect(request?.method).toBe('POST');
    expect(JSON.parse(String(request?.body))).toEqual(transfer);
    expect(editor.data()).toEqual(after);
    await editor.setTab('Historial');
    await fixture.whenStable();
    const movement = view.querySelector('details')?.textContent;
    expect(movement).toContain('Transferencia de carreras');
    expect(movement).toContain('direccion · Baja');
    expect(movement).toContain('coordinacion · Activa');
    expect(movement).toContain('LAF · Virtual · A · 2027-01-04 – 2027-01-04');
  });

  it('descarta una página tardía al cambiar de pestaña y renueva el directorio', async () => {
    let finish!: (value: Response) => void;
    const pending = new Promise<Response>((resolve) => {
      finish = resolve;
    });
    const api = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(before))
      .mockResolvedValueOnce(
        Response.json({ users: [], careers: [], history: before.history, next: 'a|b' }),
      )
      .mockReturnValueOnce(pending)
      .mockResolvedValueOnce(Response.json(after));
    vi.stubGlobal('fetch', api);
    const fixture = TestBed.createComponent(Directory);
    const editor = fixture.componentInstance;
    await vi.waitFor(() => expect(editor.ready()).toBe(true));
    await editor.setTab('Historial');
    const late = editor.turnPage(1);
    expect(String(api.mock.calls[2][0])).toContain('cursor=a%7Cb');
    await editor.setTab('Usuarios');
    finish(new Response(null, { status: 503 }));
    await late;
    expect(editor.ready()).toBe(true);
    expect(editor.data()).toEqual(after);
    expect(editor.page()).toBe(0);
  });

  it('distingue todas las fichas en revisión de un directorio vacío', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          users: [],
          careers: [],
          history: [],
          issues: [{ reference: 'abc123', reason: 'Vigencia incompleta' }],
        }),
      ),
    );
    const fixture = TestBed.createComponent(Directory);
    await vi.waitFor(() => expect(fixture.componentInstance.ready()).toBe(true));
    await fixture.whenStable();
    const view: HTMLElement = fixture.nativeElement;
    expect(view.querySelector('[role="alert"]')?.textContent).toContain('Vigencia incompleta');
    expect(view.textContent).not.toContain('Aún no hay usuarios registrados');
    expect(view.textContent).not.toContain('Sin coincidencias');
  });
});
