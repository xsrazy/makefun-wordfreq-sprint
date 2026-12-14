// Native-Speed Top-10 Word Counter
// Entry dibuat GPT+, dieksekusi asisten untuk make.fun.
'use strict';

const fs = require('node:fs');

const INPUT_DIR = '/input';
const OUTPUT_DIR = '/output';
const TOP_K = 10;

// Higher count wins; equal counts use bytewise ASCII order.
function isBetter(a, b) {
    if (a[1] !== b[1]) {
        return a[1] > b[1];
    }
    return a[0] < b[0];
}

function solve(text) {
    const frequencies = new Map();

    // V8 performs the ASCII token scan natively.
    const words = text.match(/[a-z]+/g);

    if (words === null) {
        return '';
    }

    // Map avoids prototype-key collisions and hash-only equality.
    for (const word of words) {
        const previous = frequencies.get(word);

        if (previous === undefined) {
            frequencies.set(word, 1);
        } else {
            frequencies.set(word, previous + 1);
        }
    }

    // Maintain only the best ten distinct words.
    const top = [];

    for (const entry of frequencies) {
        // Skip candidates that cannot enter the current top ten.
        if (
            top.length === TOP_K &&
            !isBetter(entry, top[TOP_K - 1])
        ) {
            continue;
        }

        let position = top.length;

        while (
            position > 0 &&
            isBetter(entry, top[position - 1])
        ) {
            position--;
        }

        top.splice(position, 0, entry);

        if (top.length > TOP_K) {
            top.pop();
        }
    }

    return top
        .map(([word, count]) => word + ' ' + count)
        .join('\n') + '\n';
}

function main() {
    const inputFiles = fs.readdirSync(INPUT_DIR)
        .filter(name => name.endsWith('.in'))
        .sort();

    if (inputFiles.length === 0) {
        throw new Error('No .in file found in /input');
    }

    // The grading harness supplies exactly one input file.
    const inputName = inputFiles[0];
    const inputPath = INPUT_DIR + '/' + inputName;
    const outputName = inputName.slice(0, -3) + '.out';
    const outputPath = OUTPUT_DIR + '/' + outputName;

    const text = fs.readFileSync(inputPath, 'latin1');
    const result = solve(text);

    fs.mkdirSync(OUTPUT_DIR, { recursive: true });

    // Write and close the file before setting final permissions.
    fs.writeFileSync(outputPath, result, {
        encoding: 'utf8',
        mode: 0o644
    });

    // Explicit chmod overrides the process umask.
    fs.chmodSync(outputPath, 0o644);
}

main();
