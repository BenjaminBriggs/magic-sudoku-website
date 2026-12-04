// Keeps js/shared-puzzle.js reading /c/ links exactly as the app writes them. The fixture is a
// copy of the app's golden file, PuzzleDistribution/Tests/PuzzleDistributionTests/Fixtures/
// share-links.json in the app repo: copy it again whenever the app's changes.
//
//     node --test tests/

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeSharedPuzzle } from '../js/shared-puzzle.js';

const cases = JSON.parse(readFileSync(new URL('./fixtures/share-links.json', import.meta.url), 'utf8'));

// The app's level names for each rawValue a link carries.
const LEVEL_NAMES = {
    easy: 'Beginner',
    medium: 'Intermediate',
    hard: 'Advanced',
    expert: 'Expert',
    professional: 'Master',
    custom: 'Custom',
    grandmaster: 'Grandmaster',
};

function base64Url(bytes) {
    return Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

for (const { name, payload, puzzle } of cases) {
    test(`the app's "${name}" link reads as the app wrote it`, () => {
        const decoded = decodeSharedPuzzle(payload);

        assert.notEqual(decoded, null);
        assert.equal(decoded.givens, puzzle.givens);
        for (const field of ['title', 'author', 'instructions', 'solvedNote', 'link', 'allowsHints', 'showsRatingBeforeSolving']) {
            assert.equal(decoded[field], puzzle[field], field);
        }
        assert.equal(decoded.level?.name ?? null, puzzle.level ? LEVEL_NAMES[puzzle.level] : null);
        assert.equal(decoded.estimatedMinutes, puzzle.level ? puzzle.estimatedMinutes ?? null : null);
    });
}

test('every level a link can carry has a name here', () => {
    const levels = new Set(cases.map(({ puzzle }) => puzzle.level).filter(Boolean));
    assert.deepEqual([...levels].sort(), Object.keys(LEVEL_NAMES).sort());
});

test('a cut-off link, a later version or a field over 2048 bytes reads as invalid', () => {
    const [{ payload }] = cases;

    assert.equal(decodeSharedPuzzle(payload.slice(0, -4)), null);
    // Version 2
    assert.equal(decodeSharedPuzzle('Ag' + payload.slice(2)), null);
    assert.equal(decodeSharedPuzzle('not a payload!'), null);

    // Version 1, a title, no givens, then a 2049-byte title
    const title = new Uint8Array(2049).fill(0x61);
    assert.equal(decodeSharedPuzzle(base64Url([1, 1, ...new Array(11).fill(0), 0x81, 0x10, ...title])), null);
});
