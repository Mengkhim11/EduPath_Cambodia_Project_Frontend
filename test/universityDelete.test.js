import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import nodeTest from 'node:test';
import vm from 'node:vm';

const { SourceTextModule, SyntheticModule } = vm;
const test = SourceTextModule ? nodeTest : (name, run) => nodeTest(name, { skip: 'Requires --experimental-vm-modules' }, run);

const source = await readFile(new URL('../src/services/universityService.js', import.meta.url), 'utf8');

async function setup(capability, onDelete = () => ({ message: 'University removed.' })) {
  const calls = [];
  const api = new SyntheticModule(['apiRequest'], function () {
    this.setExport('apiRequest', async (path, options) => {
      calls.push({ path, ...options });
      return options.method === 'DELETE' ? onDelete() : capability();
    });
  });
  const service = new SourceTextModule(source);
  await service.link(specifier => {
    assert.equal(specifier, './apiClient.js');
    return api;
  });
  await service.evaluate();
  return { remove: service.namespace.universityService.remove, calls };
}

const path = '/universities/42/guarded-delete';

test('verifies the capability and uses only the dedicated authenticated DELETE endpoint', async () => {
  const { remove, calls } = await setup(() => ({ guardedUniversityDeletion: 1 }));
  assert.deepEqual(await remove(42), { message: 'University removed.' });
  assert.deepEqual(calls, [{ path, auth: true }, { path, method: 'DELETE', auth: true }]);
});

test('sends no DELETE for an old backend, an invalid marker, or an unreachable backend', async () => {
  const probes = [
    () => { throw Object.assign(new Error('Not found'), { status: 404 }); },
    () => ({ guardedUniversityDeletion: '1' }),
    () => { throw new Error('Network error'); },
  ];
  for (const probe of probes) {
    const { remove, calls } = await setup(probe);
    await assert.rejects(remove(42), /could not verify support/);
    assert.deepEqual(calls, [{ path, auth: true }]);
  }
});

test('surfaces the TiDB refusal and a guarded DELETE conflict without retrying', async () => {
  const refused = await setup(() => { throw Object.assign(new Error('Unavailable on TiDB'), { status: 503 }); });
  await assert.rejects(refused.remove(42), /Unavailable on TiDB/);
  assert.deepEqual(refused.calls, [{ path, auth: true }]);
  const linked = await setup(() => ({ guardedUniversityDeletion: 1 }), () => {
    throw Object.assign(new Error('The university has linked records.'), { status: 409 });
  });
  await assert.rejects(linked.remove(42), /linked records/);
  assert.deepEqual(linked.calls, [{ path, auth: true }, { path, method: 'DELETE', auth: true }]);
});
