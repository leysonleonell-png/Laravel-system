<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolesAndPermissionsSeeder extends Seeder
{
    /**
     * The permission matrix. Each role gets its own permission set.
     *
     * Hierarchy: super_admin (full) > admin (limited manage) > user (view only).
     *
     * @var array<string, list<string>>
     */
    public const MATRIX = [
        'super_admin' => [
            'dashboard.view',
            'clinics.manage',
            'users.view', 'users.create', 'users.update', 'users.delete',
            'roles.view', 'roles.create', 'roles.update', 'roles.delete',
            'permissions.view', 'permissions.create', 'permissions.update', 'permissions.delete',
        ],
        'admin' => [
            'dashboard.view',
            'clinics.manage',
            'users.view', 'users.create', 'users.update',
            'roles.view',
            'permissions.view',
        ],
        'user' => ['dashboard.view'],
    ];

    /**
     * Legacy role names mapped to their replacements.
     * Previous hierarchy: admin > manager > member.
     *
     * @var array<string, string>
     */
    public const LEGACY_ROLE_MAP = [
        'admin' => 'super_admin',
        'manager' => 'admin',
        'member' => 'user',
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        collect(self::MATRIX)
            ->flatten()
            ->unique()
            ->each(fn (string $name): Permission => Permission::firstOrCreate(['name' => $name, 'guard_name' => 'web']));

        // Ensure the new hierarchy exists first with the correct permissions,
        // so legacy users can be moved before old roles are cleaned up.
        // Note: `admin` existed in the old hierarchy with full access. Its
        // users must become `super_admin` before `admin` is re-synced to the
        // limited set below.
        foreach (self::MATRIX as $roleName => $permissionNames) {
            if ($roleName === 'admin' && Role::query()->where('name', 'admin')->exists()) {
                continue;
            }

            $role = Role::firstOrCreate(['name' => $roleName, 'guard_name' => 'web']);
            $role->syncPermissions($permissionNames);
        }

        $this->migrateLegacyRoles();

        // Now `admin` safely represents the limited role.
        $admin = Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        $admin->syncPermissions(self::MATRIX['admin']);

        // Backfill Spatie roles from the role column so existing
        // accounts keep working, and normalize the column afterwards.
        User::query()->chunkById(200, function ($users): void {
            foreach ($users as $user) {
                $raw = (string) ($user->getRawOriginal('role') ?? $user->role ?? '');
                $mapped = self::LEGACY_ROLE_MAP[$raw] ?? $raw;
                $role = in_array($mapped, array_keys(self::MATRIX), true) ? $mapped : 'user';
                $user->assignSingleRole($role);
            }
        });

        $this->migrateLegacyRoles();

        // Remove renamed legacy roles once nobody uses them.
        foreach (['manager', 'member'] as $legacy) {
            $role = Role::query()->where('name', $legacy)->first();

            if ($role && ! $role->users()->exists()) {
                $role->delete();
            }
        }

        app()[PermissionRegistrar::class]->forgetCachedPermissions();
    }

    /**
     * Move users holding legacy Spatie roles onto the new hierarchy.
     */
    private function migrateLegacyRoles(): void
    {
        foreach (self::LEGACY_ROLE_MAP as $legacy => $target) {
            if ($legacy === $target) {
                continue;
            }

            if (! Role::query()->where('name', $legacy)->exists()) {
                continue;
            }

            if (! Role::query()->where('name', $target)->exists()) {
                Role::firstOrCreate(['name' => $target, 'guard_name' => 'web'])
                    ->syncPermissions(self::MATRIX[$target]);
            }

            User::role($legacy)->chunkById(200, function ($users) use ($legacy, $target): void {
                foreach ($users as $user) {
                    $user->removeRole($legacy);

                    if (! $user->hasRole($target)) {
                        $user->assignRole($target);
                    }

                    $user->forceFill(['role' => $target])->saveQuietly();
                }
            });
        }
    }
}
