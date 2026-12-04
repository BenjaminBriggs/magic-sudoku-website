// Covers js/puzzle-preview.js: the tags the edge function writes into a puzzle page, and the
// picture it draws, for whatever a setter types.
//
//     node --test tests/

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withPreviewTags } from '../js/puzzle-preview.js';

const PAGE = `<!DOCTYPE html>
<html>
<head>
    <title>A Sudoku puzzle - Magic Sudoku</title>
    <meta property="og:title" content="A Sudoku puzzle made in Magic Sudoku">
    <meta name="twitter:title" content="A Sudoku puzzle made in Magic Sudoku">
    <script>window.headScript = true;</script>
</head>
<body></body>
</html>`;

function escaped(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function preview(title) {
    return { title, description: `by ${title}`, imagePath: '/og/c/x.png' };
}

test('the page\'s own og: tags and title give way to the puzzle\'s', () => {
    const html = withPreviewTags(PAGE, preview('Midnight Pinwheel'), 'https://magic-sudoku.com/c/x');

    assert.match(html, /<title>Midnight Pinwheel - Magic Sudoku<\/title>/);
    assert.match(html, /<meta property="og:title" content="Midnight Pinwheel">/);
    assert.match(html, /<meta property="og:image" content="https:\/\/magic-sudoku.com\/og\/c\/x.png">/);
    assert.equal(html.includes('made in Magic Sudoku'), false);
});

// String.replace reads $&, $`, $' and $<name> in a replacement string as the matched text, the
// text before or after it and a named group, so a title holding one spliced the page into itself.
for (const title of ['Cost $& more', 'Before $` this', 'After $\' that', 'Named $<x>', 'Two $$ signs', 'Group $1', 'Q&A "$\'"']) {
    test(`a title like ${JSON.stringify(title)} is written as it is`, () => {
        const html = withPreviewTags(PAGE, preview(title), 'https://magic-sudoku.com/c/x');

        assert.equal(html.match(/<\/head>/g).length, 1);
        assert.equal(html.match(/<script>/g).length, 1);
        assert.equal(html.match(/<title>/g).length, 1);
        assert.ok(html.includes(`<title>${escaped(title)} - Magic Sudoku</title>`));
        assert.ok(html.includes(`<meta property="og:title" content="${escaped(title)}">`));
        assert.ok(html.includes(`<meta property="og:description" content="${escaped(`by ${title}`)}">`));
    });
}

