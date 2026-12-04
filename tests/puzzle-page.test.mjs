// Covers js/puzzle-page.js: which squares a tap on the pages' board highlights, and that every
// page's own module script still parses after its shared parts moved there.
//
//     node --test tests/

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { boxIndex, isPeer } from '../js/puzzle-page.js';

test('squares are numbered into boxes across then down', () => {
    assert.equal(boxIndex(0), 0);
    assert.equal(boxIndex(8), 2);
    assert.equal(boxIndex(30), 4);
    assert.equal(boxIndex(80), 8);
});

test('a square\'s peers share its row, column or box, and nothing else', () => {
    const peers = Array.from({ length: 81 }, (_, i) => i).filter((i) => i !== 40 && isPeer(40, i));

    assert.equal(peers.length, 20);
    assert.ok(isPeer(0, 8) && isPeer(0, 72) && isPeer(0, 20));
    assert.equal(isPeer(0, 21), false);
});

for (const page of ['puzzle.html', 'shared.html', 'daily.html']) {
    test(`${page}'s module script parses`, () => {
        const html = readFileSync(new URL(`../${page}`, import.meta.url), 'utf8');
        const scripts = [...html.matchAll(/<script type="module">([\s\S]*?)<\/script>/g)].map((match) => match[1]);

        assert.equal(scripts.length, 1);
        const folder = mkdtempSync(join(tmpdir(), 'page-script-'));
        try {
            const file = join(folder, 'script.mjs');
            writeFileSync(file, scripts[0]);
            const check = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
            assert.equal(check.status, 0, check.stderr);
        } finally {
            rmSync(folder, { recursive: true, force: true });
        }
    });
}
