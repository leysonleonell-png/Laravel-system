const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');

const root = path.resolve(__dirname, '../..');

test('verification colors and explanations follow actual account status', () => {
    const { VerificationStatus } = loadComponent(
        'resources/js/components/verification-status.tsx',
    );
    for (const [total, verified, tone, explanation] of [
        [0, 0, 'info', 'No accounts to verify yet'],
        [5, 4, 'warning', '1 account needs email verification'],
        [5, 2, 'warning', '3 accounts need email verification'],
        [5, 5, 'success', 'All account emails are verified'],
    ]) {
        const html = renderToStaticMarkup(
            React.createElement(VerificationStatus, { total, verified }),
        );
        assert.ok(html.includes(`bg-${tone}-soft`));
        assert.ok(html.includes(explanation));
        assert.match(html, /aria-hidden="true"/);
    }
});

test('branded preloader preserves status, indeterminate progress, and reduced motion', () => {
    const { default: PagePreloader } = loadComponent(
        'resources/js/components/page-preloader.tsx',
    );
    const html = renderToStaticMarkup(
        React.createElement(PagePreloader, {
            message: 'Preparing your next page',
            label: 'Loading page',
        }),
    );
    assert.match(html, /role="status"/);
    assert.match(html, /aria-atomic="true"/);
    assert.match(html, /ClinicManage/);
    assert.match(html, /Preparing your next page/);
    assert.match(html, /role="progressbar"/);
    assert.doesNotMatch(html, /aria-valuenow|animate-ping/);
    assert.match(html, /motion-reduce:animate-none/);
    assert.match(html, /lucide-heart-pulse/);
    assert.match(html, /Care/);
    assert.match(html, /alt="ClinicManage logo"/);
    assert.match(html, /aria-valuetext="Preparing your next page"/);
    assert.doesNotMatch(html, />\s*\d+%\s*</);
    const leaving = renderToStaticMarkup(
        React.createElement(PagePreloader, { isLeaving: true }),
    );
    assert.match(leaving, /opacity-0/);
    assert.match(leaving, /pointer-events-none/);
    assert.match(leaving, /motion-reduce:transition-none/);
    assert.match(leaving, /aria-hidden="true"/);
    assert.doesNotMatch(leaving, /animate-rocket-hover|animate-rocket-flame/);
    assert.doesNotMatch(html, /-translate-y-64/);
});

function luminance(hex) {
    const channels = hex.match(/[a-f\d]{2}/gi).map((channel) => {
        const value = parseInt(channel, 16) / 255;
        return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

for (const selector of [':root', '.dark']) {
    test(`${selector} theme text meets WCAG AA contrast on its surfaces`, () => {
        const css = readFileSync(
            path.join(root, 'resources/css/app.css'),
            'utf8',
        );
        const block = css.slice(css.indexOf(`${selector} {`)).split('}')[0];
        const tokens = Object.fromEntries(
            [...block.matchAll(/--([\w-]+):\s*(#[a-f\d]{6});/gi)].map(
                (match) => [match[1], match[2]],
            ),
        );
        for (const [text, surface] of [
            ['foreground', 'background'],
            ['muted-foreground', 'card'],
            ['primary-foreground', 'primary'],
            ['accent-foreground', 'accent'],
            ['success', 'success-soft'],
            ['warning', 'warning-soft'],
            ['info', 'info-soft'],
            ['danger', 'danger-soft'],
        ]) {
            const values = [
                luminance(tokens[text]),
                luminance(tokens[surface]),
            ].sort((a, b) => a - b);
            const ratio = (values[1] + 0.05) / (values[0] + 0.05);
            assert.ok(
                ratio >= 4.5,
                `${text} on ${surface}: ${ratio.toFixed(2)}:1`,
            );
        }
    });
}

function loadComponent(relativePath, overrides = {}) {
    const filename = path.join(root, relativePath);
    const compiled = ts.transpileModule(readFileSync(filename, 'utf8'), {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            jsx: ts.JsxEmit.ReactJSX,
            esModuleInterop: true,
        },
    }).outputText;
    const componentModule = new Module(filename, module);
    componentModule.filename = filename;
    componentModule.paths = Module._nodeModulePaths(path.dirname(filename));
    const originalRequire = componentModule.require.bind(componentModule);
    componentModule.require = (name) => {
        if (Object.hasOwn(overrides, name)) {
            return overrides[name];
        }
        if (name === 'lucide-react') {
            return originalRequire(
                path.join(
                    root,
                    'node_modules/lucide-react/dist/esm/lucide-react.js',
                ),
            );
        }
        if (name === '@inertiajs/react') {
            return originalRequire(
                path.join(root, 'node_modules/@inertiajs/react/dist/index.js'),
            );
        }

        if (name.startsWith('@/') || name.startsWith('.')) {
            const target = name.startsWith('@/')
                ? path.join(root, 'resources/js', name.slice(2))
                : path.resolve(path.dirname(filename), name);
            const source = [
                target + '.tsx',
                target + '.ts',
                path.join(target, 'index.ts'),
            ].find((candidate) => existsSync(candidate));

            if (source) {
                return loadComponent(path.relative(root, source), overrides);
            }
        }

        return originalRequire(name);
    };
    componentModule._compile(compiled, filename);
    return componentModule.exports;
}

const { Button } = loadComponent('resources/js/components/ui/button.tsx');
const { Input } = loadComponent('resources/js/components/ui/input.tsx');
const { DashboardMetric } = loadComponent(
    'resources/js/components/dashboard-metric.tsx',
);
const { InlineRefreshIndicator } = loadComponent(
    'resources/js/components/auto-refresh-indicator.tsx',
);
const { Users } = require(
    path.join(root, 'node_modules/lucide-react/dist/esm/lucide-react.js'),
);

test('dashboard metrics show a readable count and support filtered navigation', () => {
    const html = renderToStaticMarkup(
        React.createElement(DashboardMetric, {
            title: 'Admins',
            value: 1250,
            description: 'Administrative access',
            icon: Users,
            iconClass: 'text-primary',
            href: { url: '/users?role=admin', method: 'get' },
        }),
    );
    assert.match(html, /1,250/);
    assert.match(html, /href="\/users\?role=admin"/);
    assert.match(html, /aria-label="Admins: 1,250. View users"/);
});

test('dashboard metrics without view permission have no navigation affordance', () => {
    const html = renderToStaticMarkup(
        React.createElement(DashboardMetric, {
            title: 'Total users',
            value: 0,
            description: 'Registered clinic accounts',
            icon: Users,
            iconClass: 'text-primary',
        }),
    );
    assert.match(html, /<article /);
    assert.match(html, />0</);
    assert.doesNotMatch(html, /href=|View users/);
});

test('metric accents are decorative and preserve readable account data', () => {
    for (const accent of ['blue', 'violet', 'emerald', 'amber']) {
        const html = renderToStaticMarkup(
            React.createElement(DashboardMetric, {
                title: 'Accounts',
                value: 42,
                description: 'Registered accounts',
                icon: Users,
                iconClass: 'text-primary',
                accent,
            }),
        );
        assert.match(html, /from-brand-500\/70/);
        assert.match(html, /aria-hidden="true"/);
        assert.match(html, />42</);
        assert.match(html, /Registered accounts/);
    }
});

test('interactive dashboard metrics retain keyboard focus and reduced motion support', () => {
    const html = renderToStaticMarkup(
        React.createElement(DashboardMetric, {
            title: 'Accounts',
            value: 42,
            description: 'Registered accounts',
            icon: Users,
            iconClass: 'text-primary',
            href: { url: '/users', method: 'get' },
        }),
    );
    assert.match(html, /focus-visible:ring-2/);
    assert.match(html, /motion-reduce:transform-none/);
    assert.match(html, /Registered accounts/);
});

test('refresh controls remain labeled on mobile and avoid repeated live announcements', () => {
    const html = renderToStaticMarkup(
        React.createElement(InlineRefreshIndicator, {
            isEnabled: false,
            isRefreshing: true,
            lastRefreshed: new Date('2026-10-09T00:00:00Z'),
            onToggle: () => {},
            onRefresh: () => {},
        }),
    );
    assert.match(html, /aria-label="Dashboard refresh controls"/);
    assert.match(html, /aria-label="Resume auto-refresh"/);
    assert.match(html, /aria-pressed="false"/);
    assert.match(html, /aria-live="off"/);
    assert.match(html, /disabled=""/);
    assert.doesNotMatch(html, /aria-live="polite"/);
});

const { CrudHero, ConfirmSubmitButton } = loadComponent(
    'resources/js/components/crud-hero.tsx',
);
const { EnhancedEmptyState, EmptyStates } = loadComponent(
    'resources/js/components/enhanced-empty-state.tsx',
);
const { default: AppearanceTabs } = loadComponent(
    'resources/js/components/appearance-tabs.tsx',
);

test('primary actions have brand contrast and preserve disabled state', () => {
    const html = renderToStaticMarkup(
        React.createElement(Button, { disabled: true }, 'Save'),
    );
    assert.match(html, /bg-brand-700/);
    assert.match(html, /text-white/);
    assert.match(html, /hover:bg-brand-800/);
    assert.match(html, /focus-visible:ring-/);
    assert.match(html, /disabled=""/);
});

test('default controls offer consistent sizing for clinic forms', () => {
    const button = renderToStaticMarkup(
        React.createElement(Button, { type: 'submit' }, 'Save changes'),
    );
    const input = renderToStaticMarkup(
        React.createElement(Input, { 'aria-label': 'Full name' }),
    );
    for (const html of [button, input]) {
        assert.match(html, /h-10/);
        assert.match(html, /rounded-lg/);
        assert.match(html, /focus-visible:ring/);
    }
    assert.match(button, /type="submit"/);
    assert.match(input, /aria-label="Full name"/);
});
test('outline actions remain distinct from primary actions', () => {
    const html = renderToStaticMarkup(
        React.createElement(Button, { variant: 'outline' }, 'Cancel'),
    );
    assert.match(html, /border-(border|input)/);
    assert.match(html, /bg-card/);
    assert.doesNotMatch(html, /bg-brand-700/);
});

test('inputs preserve accessible attributes and allow page style overrides', () => {
    const html = renderToStaticMarkup(
        React.createElement(Input, {
            'aria-label': 'Email',
            'aria-invalid': true,
            type: 'email',
            className: 'h-12',
        }),
    );
    assert.match(html, /border-(border|input)/);
    assert.match(html, /bg-card/);
    assert.match(html, /aria-label="Email"/);
    assert.match(html, /aria-invalid="true"/);
    assert.match(html, /h-12/);
    assert.doesNotMatch(html, /\bh-10\b/);
    assert.match(html, /focus-visible:ring/);
    assert.match(html, /aria-invalid:border-destructive/);
});

test('refined cards retain accessible grouping, content, and compact overrides', () => {
    const { Card, CardContent } = loadComponent(
        'resources/js/components/ui/card.tsx',
    );
    const html = renderToStaticMarkup(
        React.createElement(
            Card,
            {
                role: 'region',
                'aria-label': 'Patient overview',
                className: 'py-4',
            },
            React.createElement(CardContent, {}, 'Patient records'),
        ),
    );
    assert.match(html, /role="region"/);
    assert.match(html, /aria-label="Patient overview"/);
    assert.match(html, /Patient records/);
    assert.match(html, /py-4/);
    assert.doesNotMatch(html, /\bpy-6\b/);
});

test('page headers expose a single title and keep the primary action visible', () => {
    const html = renderToStaticMarkup(
        React.createElement(CrudHero, {
            title: 'User management',
            description: 'Manage clinic accounts.',
            action: React.createElement(Button, null, 'Add user'),
        }),
    );
    assert.match(html, /<header /);
    assert.equal((html.match(/<h1 /g) || []).length, 1);
    assert.match(html, /User management/);
    assert.match(html, /Manage clinic accounts/);
    assert.match(html, /Add user/);
    assert.doesNotMatch(html, /bg-blue-950|radial-gradient/);
});

test('management header accents preserve titles and action controls', () => {
    for (const accent of ['blue', 'violet', 'emerald']) {
        const html = renderToStaticMarkup(
            React.createElement(CrudHero, {
                accent,
                title: 'Manage access',
                description: 'Review account access.',
                action: React.createElement(
                    Button,
                    { disabled: true },
                    'Add account',
                ),
            }),
        );
        assert.match(html, /bg-card/);
        assert.match(html, /viewBox="0 0 220 140"/);
        assert.match(html, /Manage access/);
        assert.match(html, /Add account/);
        assert.match(html, /disabled=""/);
        assert.match(html, /aria-hidden="true"/);
        assert.equal((html.match(/<h1 /g) || []).length, 1);
    }
});

test('account access layouts preserve page titles, form content, and home navigation', () => {
    const { default: AuthSimpleLayout } = loadComponent(
        'resources/js/layouts/auth/auth-simple-layout.tsx',
    );
    for (const title of [
        'Create account',
        'Reset password',
        'Verify your email',
        'Confirm password',
        'Two-factor authentication',
    ]) {
        const html = renderToStaticMarkup(
            React.createElement(
                AuthSimpleLayout,
                {
                    title,
                    description: 'Continue with your clinic account.',
                },
                React.createElement('input', {
                    name: 'email',
                    'aria-label': 'Email',
                }),
            ),
        );
        assert.match(html, /<main /);
        assert.match(html, /aria-label="ClinicManage home"/);
        assert.match(html, /href="\/"/);
        assert.match(html, /aria-label="Email"/);
        assert.match(html, /Continue with your clinic account/);
        assert.equal((html.match(/<h1 /g) || []).length, 1);
        assert.ok(html.includes(title));
    }
});

test('sign-in design preserves the form and labels the clinic photo', () => {
    const { default: AuthPhotoLayout } = loadComponent(
        'resources/js/layouts/auth/auth-photo-layout.tsx',
    );
    const html = renderToStaticMarkup(
        React.createElement(
            AuthPhotoLayout,
            {
                title: 'Sign in',
                description: 'Access your clinic account.',
            },
            React.createElement('button', { type: 'submit' }, 'Continue'),
        ),
    );
    assert.match(html, /Better care/);
    assert.match(html, /Back to home/);
    assert.match(html, /Your clinic workspace/);
    assert.match(html, /src="\/images\/clinic-reception.jpg"/);
    assert.match(html, /alt="Clinic care team"/);
    assert.match(html, /type="submit">Continue/);
    assert.match(html, /Starts with you/);
    assert.match(html, /aria-label="ClinicManage home"/);
    assert.match(html, /\[--muted-foreground:#68505c\]/);
    assert.match(html, /\[--success:#35644a\]/);
    assert.equal((html.match(/<h1 /g) || []).length, 1);
    assert.doesNotMatch(html, /Portal online/);
});

function renderLogin({
    errors = {},
    processing = false,
    canResetPassword = true,
    status,
} = {}) {
    const { default: Login } = loadComponent(
        'resources/js/pages/auth/login.tsx',
        {
            '@inertiajs/react': {
                Head: () => null,
                Link: ({ href, ...props }) =>
                    React.createElement('a', {
                        ...props,
                        href: typeof href === 'string' ? href : href.url,
                    }),
                useForm: (data) => ({
                    data,
                    errors,
                    processing,
                    setData() {},
                    post() {},
                    clearErrors() {},
                    reset() {},
                }),
            },
            '@/components/passkey-verify': () => null,
        },
    );
    return renderToStaticMarkup(
        React.createElement(Login, { canResetPassword, status }),
    );
}

test('redesigned login preserves accessible credentials and account navigation', () => {
    const html = renderLogin();
    assert.match(html, /name="email"/);
    assert.match(html, /name="password"/);
    assert.match(html, /autoComplete="username"/);
    assert.match(html, /autoComplete="current-password"/);
    assert.match(html, /aria-label="Show password"/);
    assert.match(html, /href="\/forgot-password"/);
    assert.match(html, /href="\/register"/);
    assert.match(html, /data-test="login-button"/);
    assert.match(html, /bg-\[#e6f5ac\]/);
    assert.match(html, /text-\[#24111b\]/);
    assert.doesNotMatch(html, /Passkey support|Secure sign-in/);
});

test('login error feedback is associated with its fields', () => {
    const html = renderLogin({
        errors: {
            email: 'Email is required.',
            password: 'Password is required.',
        },
    });
    assert.match(html, /aria-describedby="email-error"/);
    assert.match(html, /aria-describedby="password-error"/);
    assert.equal((html.match(/aria-invalid="true"/g) || []).length, 2);
    assert.equal((html.match(/role="alert"/g) || []).length, 2);
    assert.match(html, /Email is required/);
    assert.match(html, /Password is required/);
});

test('login respects password recovery availability and submission state', () => {
    const html = renderLogin({
        processing: true,
        canResetPassword: false,
        status: 'Your password has been reset.',
    });
    assert.doesNotMatch(html, /Forgot password/);
    assert.match(html, /aria-busy="true"/);
    assert.match(html, /disabled=""/);
    assert.match(html, /Signing you in/);
    assert.match(html, /role="status"/);
    assert.match(html, /Your password has been reset/);
});

test('face verification uses a compact scanner with enrollment safeguards', () => {
    const { default: FaceVerification } = loadComponent(
        'resources/js/pages/auth/face-verification.tsx',
        {
            '@inertiajs/react': {
                Head: () => null,
                Link: ({ href, as, ...props }) =>
                    React.createElement(as || 'a', props),
                useForm: (data) => ({ data, errors: {}, processing: false }),
            },
        },
    );
    for (const enrolling of [true, false]) {
        const html = renderToStaticMarkup(
            React.createElement(FaceVerification, {
                enrolling,
                challenge: 'test-challenge',
            }),
        );
        assert.equal((html.match(/<h1 /g) || []).length, 1);
        assert.match(html, /Live camera preview for face verification/);
        assert.match(html, /aspect-\[4\/3\]/);
        assert.match(html, /object-contain/);
        assert.match(html, /Before you capture/);
        assert.match(html, /viewBox="0 0 320 180"/);
        assert.match(html, /Camera offline/);
        assert.match(html, /disabled=""/);
        assert.match(html, /aria-live="polite"/);
        if (enrolling) {
            assert.match(html, /autoComplete="current-password"/);
            assert.match(html, /type="checkbox"/);
            assert.match(html, /Capture and enroll/);
        } else {
            assert.doesNotMatch(html, /face-password|type="checkbox"/);
            assert.match(html, /Verify and continue/);
        }
    }
});

test('face verification has its own narrow layout without the login photo panel', () => {
    const { default: AuthLayout } = loadComponent(
        'resources/js/layouts/auth-layout.tsx',
        {
            '@inertiajs/react': {
                usePage: () => ({ component: 'auth/face-verification' }),
            },
        },
    );
    const html = renderToStaticMarkup(
        React.createElement(AuthLayout, {}, 'Scanner content'),
    );
    assert.match(html, /max-w-3xl/);
    assert.match(html, /Scanner content/);
    assert.doesNotMatch(html, /clinic-reception|<aside|<h1/);
});

test('clinic workspace preserves section navigation, real counts, and empty directory actions', () => {
    const { default: ClinicManagement } = loadComponent(
        'resources/js/pages/clinic-management.tsx',
        {
            '@inertiajs/react': {
                Head: () => null,
                Link: ({ href, ...props }) =>
                    React.createElement('a', {
                        ...props,
                        href: typeof href === 'string' ? href : href.url,
                    }),
                useForm: (data) => ({ data, errors: {}, processing: false }),
            },
        },
    );
    const html = renderToStaticMarkup(
        React.createElement(ClinicManagement, {
            activeTab: 'patients',
            records: { data: [], current_page: 1, last_page: 1, total: 0 },
            clinics: [],
            patients: [],
            staff: [],
            stats: { clinics: 0, patients: 1234, today: 7, staff: 12 },
            filters: { search: '', clinic_id: null, status: '' },
            timezone: 'Asia/Manila',
        }),
    );
    assert.equal((html.match(/<h1 /g) || []).length, 1);
    assert.doesNotMatch(
        html,
        /clinic\.png|One team\. Better care\.|Care starts with a connected team/,
    );
    assert.match(html, /Clinic workspace/);
    assert.match(html, /Patients directory/);
    assert.match(html, /No patients found/);
    assert.match(html, /Set up a clinic/);
    assert.match(html, /viewBox="0 0 180 110"/);
    assert.match(html, /lg:hidden/);
    assert.match(html, /aria-label="Clinic sections"/);
    assert.equal((html.match(/aria-current="page"/g) || []).length, 2);
    assert.match(html, /tab=patients/);
    assert.match(html, />1234</);
    assert.match(html, /Appointments today/);
    assert.match(html, /disabled=""[^>]*>.*?Add patient/s);
    assert.match(html, /motion-reduce:transform-none/);
});

test('the public landing design keeps the sign-in destination and feature content', () => {
    const { default: Welcome } = loadComponent(
        'resources/js/pages/welcome.tsx',
        {
            '@inertiajs/react': {
                Head: () => null,
                Link: ({ href, prefetch, ...props }) =>
                    React.createElement('a', {
                        ...props,
                        href: typeof href === 'string' ? href : href.url,
                    }),
                usePage: () => ({ props: { auth: { user: null } } }),
            },
        },
    );
    const html = renderToStaticMarkup(React.createElement(Welcome, {}));
    assert.match(html, /href="\/login"/);
    assert.match(html, /<main/);
    assert.match(html, /id="features"/);
    assert.match(html, /Role-based access/);
    assert.match(html, /Appointment planning/);
    assert.match(html, /id="workflow"/);
    assert.match(html, /href="#main-content"/);
    assert.match(html, /id="main-content"/);
    assert.match(html, /Less chaos\./);
    assert.equal((html.match(/<article /g) || []).length, 4);
    assert.match(html, /alt="A welcoming clinic reception/);
    assert.equal((html.match(/<h1 /g) || []).length, 1);
});

test('bold landing page sends signed-in users to their workspace', () => {
    const { default: Welcome } = loadComponent(
        'resources/js/pages/welcome.tsx',
        {
            '@inertiajs/react': {
                Head: () => null,
                Link: ({ href, ...props }) =>
                    React.createElement('a', {
                        ...props,
                        href: typeof href === 'string' ? href : href.url,
                    }),
                usePage: () => ({
                    props: { auth: { user: { name: 'Clinic admin' } } },
                }),
            },
        },
    );
    const html = renderToStaticMarkup(React.createElement(Welcome));
    assert.match(html, /href="\/dashboard"/);
    assert.doesNotMatch(html, /href="\/login"/);
    assert.match(html, /Go to workspace/);
});

test('bold landing palette preserves readable small text and actions', () => {
    for (const [text, background] of [
        ['#d7c2cd', '#190f16'],
        ['#e6f5ac', '#190f16'],
        ['#24111b', '#e6f5ac'],
        ['#68505c', '#f7f0ed'],
        ['#68505c', '#ecdadf'],
        ['#68505c', '#eaf0d6'],
        ['#e6cbd6', '#4b172b'],
        ['#8e3759', '#eaf0d6'],
    ]) {
        const values = [luminance(text), luminance(background)].sort(
            (a, b) => b - a,
        );
        assert.ok(
            (values[0] + 0.05) / (values[1] + 0.05) >= 4.5,
            `${text} on ${background}`,
        );
    }
});

test('submit feedback exposes busy state and prevents duplicate submissions', () => {
    const html = renderToStaticMarkup(
        React.createElement(ConfirmSubmitButton, {
            processing: true,
            label: 'Save changes',
            pendingLabel: 'Saving changes…',
        }),
    );
    assert.match(html, /aria-busy="true"/);
    assert.match(html, /disabled=""/);
    assert.match(html, /Saving changes/);
    assert.doesNotMatch(html, />Save changes</);
});

test('empty states announce their explanation without decorative motion by default', () => {
    const html = renderToStaticMarkup(
        React.createElement(EnhancedEmptyState, {
            title: 'No matches',
            description: 'Try clearing your filters.',
            illustration: 'search',
        }),
    );
    assert.match(html, /role="status"/);
    assert.match(html, /aria-labelledby=/);
    assert.match(html, /aria-describedby=/);
    assert.match(html, /Try clearing your filters/);
    assert.doesNotMatch(html, /animate-pulse|animation-delay/);
});

test('empty states do not send users to unavailable features', () => {
    for (const state of [
        EmptyStates.noUsers(undefined, false),
        EmptyStates.noNotifications(),
        EmptyStates.noPermissions(),
        EmptyStates.noAnnouncements(),
    ]) {
        assert.doesNotMatch(renderToStaticMarkup(state), /href=/);
    }
});

test('filtered empty states offer recovery without unauthorized create actions', () => {
    const html = renderToStaticMarkup(
        EmptyStates.noUsersFiltered(() => {}, undefined, false),
    );
    assert.match(html, /Reset filters/);
    assert.doesNotMatch(html, /Add user/);
});

test('theme choices expose exactly one selected option and cannot submit a form', () => {
    const html = renderToStaticMarkup(
        React.createElement(AppearanceTabs, {
            role: 'group',
            'aria-label': 'Color theme',
        }),
    );
    assert.match(html, /aria-label="Color theme"/);
    assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1);
    assert.equal((html.match(/aria-pressed="false"/g) || []).length, 2);
    assert.equal((html.match(/type="button"/g) || []).length, 3);
});

test('settings navigation identifies the current section and preserves content', () => {
    const { default: SettingsLayout } = loadComponent(
        'resources/js/layouts/settings/layout.tsx',
        {
            '@/hooks/use-current-url': {
                useCurrentUrl: () => ({
                    isCurrentOrParentUrl: (href) =>
                        href.url === '/settings/security',
                }),
            },
            '@inertiajs/react': {
                Link: ({ href, prefetch, ...props }) =>
                    React.createElement('a', { ...props, href: href.url }),
            },
        },
    );
    const html = renderToStaticMarkup(
        React.createElement(
            SettingsLayout,
            null,
            React.createElement('p', null, 'Account content'),
        ),
    );
    assert.match(html, /aria-label="Settings"/);
    assert.equal((html.match(/aria-current="page"/g) || []).length, 1);
    assert.match(html, /href="\/settings\/security"/);
    assert.match(html, /Profile/);
    assert.match(html, /Appearance/);
    assert.match(html, /Account content/);
});
