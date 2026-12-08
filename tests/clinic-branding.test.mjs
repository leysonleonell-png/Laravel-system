import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

function sourceFiles(directory) {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        const path = join(directory, entry.name);
        return entry.isDirectory() ? sourceFiles(path) : path.endsWith('.tsx') ? [path] : [];
    });
}

test('portal screens use clinic branding without school copy or assets', () => {
    for (const path of sourceFiles('resources/js')) {
        const source = readFileSync(path, 'utf8');
        assert.doesNotMatch(source, /DSSC EduManage|Davao del Sur|dssc\.edu\.ph|dssc-building|dssc-logo\.png|\b(?:school|campus|college)\b/i, path);
    }
    for (const path of ['resources/js/pages/welcome.tsx', 'resources/js/components/app-sidebar.tsx', 'resources/js/pages/auth/login.tsx']) {
        assert.match(readFileSync(path, 'utf8'), /ClinicManage/, path);
    }
});

test('clinic visual assets exist and have SVG viewboxes', () => {
    for (const asset of ['clinic-logo.svg', 'clinic-workspace.svg']) {
        assert.match(readFileSync(join('public/images', asset), 'utf8'), /<svg[^>]+viewBox=/);
    }
});

test('dashboard and shared navigation keep the clinic palette', () => {
    for (const file of [
        'resources/js/pages/dashboard.tsx',
        'resources/js/components/dashboard-metric.tsx',
        'resources/js/components/trend-chart.tsx',
        'resources/js/components/app-sidebar.tsx',
        'resources/js/components/crud-hero.tsx',
    ]) {
        assert.doesNotMatch(readFileSync(file, 'utf8'), /(?:bg|text|border|ring|from|via|to)-(?:blue|sky|indigo)-\d+/, file);
    }
});
