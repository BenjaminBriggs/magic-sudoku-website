// What the puzzle pages share: the board puzzle.html and shared.html draw from a puzzle's
// givens, and the button on those pages and daily.html that opens the link in the app. An ES
// module: the pages import it. APP_RELEASED comes from js/app-store.js, loaded before them.

export const APP_STORE_URL = 'https://apps.apple.com/app/magic-sudoku/id6742204685';

// The box, 0 to 8 across then down, that square `index` (0 to 80, row by row) is in.
export function boxIndex(index) {
    return Math.floor(Math.floor(index / 9) / 3) * 3 + Math.floor((index % 9) / 3);
}

// Whether two squares share a row, a column or a box.
export function isPeer(a, b) {
    return Math.floor(a / 9) === Math.floor(b / 9) || a % 9 === b % 9 || boxIndex(a) === boxIndex(b);
}

// Draws `givens`, 81 digits row by row with 0 for an empty square, into `board`. Tapping a
// square highlights its row, column and box, plus matching digits; tapping again clears it.
export function renderBoard(board, givens) {
    const cells = [];
    let selected = null;

    function select(index) {
        selected = selected === index ? null : index;
        const digit = selected === null ? '0' : givens.charAt(selected);
        cells.forEach((cell, i) => {
            const isFocus = i === selected;
            const isSame = isFocus === false && digit !== '0' && givens.charAt(i) === digit;
            const isRelated = selected !== null && isFocus === false && isSame === false && isPeer(selected, i);
            cell.classList.toggle('is-focus', isFocus);
            cell.classList.toggle('is-same', isSame);
            cell.classList.toggle('is-peer', isRelated);
        });
    }

    for (let i = 0; i < 81; i++) {
        const row = Math.floor(i / 9);
        const col = i % 9;
        const value = givens.charAt(i);
        const cell = document.createElement('button');
        cell.type = 'button';
        if (value !== '0') {
            cell.textContent = value;
            cell.classList.add('given');
        }
        if (col % 3 === 2) cell.classList.add(col === 8 ? 'last-col' : 'edge-r');
        if (row % 3 === 2) cell.classList.add(row === 8 ? 'last-row' : 'edge-b');
        cell.addEventListener('click', () => select(i));
        board.appendChild(cell);
        cells.push(cell);
    }
}

// 'ios' or 'mac' where the app runs, otherwise null. iPadOS Safari reports a Mac user agent,
// so a touch-enabled "Mac" is iOS.
export function appPlatform() {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIOS) return 'ios';
    return navigator.platform === 'MacIntel' ? 'mac' : null;
}

// Points `button` at `appDeepLink` where the app runs, and returns the platform; elsewhere
// leaves it alone and returns null. On a Mac it's a plain link, and the App Store covers a Mac
// without the app. On iOS a tap goes to the App Store if the app doesn't open, except before
// release, when there's no App Store page and TestFlight testers still get the link.
export function linkToApp(button, appDeepLink) {
    const platform = appPlatform();
    if (platform === null) return null;
    button.href = appDeepLink;
    if (platform === 'mac') return platform;

    button.addEventListener('click', (event) => {
        event.preventDefault();
        if (APP_RELEASED === false) {
            window.location.href = appDeepLink;
            return;
        }
        const fallbackTimer = setTimeout(() => {
            window.location.href = APP_STORE_URL;
        }, 1500);
        // If the app opened, Safari goes to the background; cancel so returning doesn't jump to the App Store
        const cancelFallback = () => clearTimeout(fallbackTimer);
        document.addEventListener('visibilitychange', cancelFallback, { once: true });
        window.addEventListener('pagehide', cancelFallback, { once: true });
        window.location.href = appDeepLink;
    });
    return platform;
}
