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
      .mockResolvedValueOnce(Response.json(after));
    vi.stubGlobal('fetch', api);
    TestBed.configureTestingModule({
      providers: [{ provide: ENABLED_CYCLES, useValue: [{ id: 'p02', name: '27-2' }] }],
    });
    const fixture = TestBed.createComponent(Directory);
    const editor = fixture.componentInstance;
    const view: HTMLElement = fixture.nativeElement;
    await vi.waitFor(() => expect(editor.ready()).toBe(true));
    expect(api.mock.calls[0][0]).toBe('/api/sistemas/directorio?periodo=p02');
    expect(editor.offerToConfirm()).toBeNull();
    expect(editor.coordinators()).toEqual([create.email]);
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
    editor.setTab('Historial');
    await fixture.whenStable();
    const movement = view.querySelector('details')?.textContent;
    expect(movement).toContain('Transferencia de carreras');
    expect(movement).toContain('direccion · Baja');
    expect(movement).toContain('coordinacion · Activa');
    expect(movement).toContain('LAF · Virtual · A · 2027-01-04 – 2027-01-04');
  });
});
