<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $tables = config('permission.table_names');
        $columns = config('permission.column_names');
        $permissionPivot = $columns['permission_pivot_key'] ?? 'permission_id';
        $rolePivot = $columns['role_pivot_key'] ?? 'role_id';
        $now = now();

        DB::table($tables['permissions'])->insertOrIgnore([
            'name' => 'clinics.manage',
            'guard_name' => 'web',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $permissionId = DB::table($tables['permissions'])
            ->where('name', 'clinics.manage')
            ->where('guard_name', 'web')
            ->value('id');

        $roleIds = DB::table($tables['roles'])
            ->where('guard_name', 'web')
            ->whereIn('name', ['admin', 'super_admin'])
            ->pluck('id');

        foreach ($roleIds as $roleId) {
            DB::table($tables['role_has_permissions'])->insertOrIgnore([
                $permissionPivot => $permissionId,
                $rolePivot => $roleId,
            ]);
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $tables = config('permission.table_names');
        $columns = config('permission.column_names');
        $permissionPivot = $columns['permission_pivot_key'] ?? 'permission_id';
        $permissionId = DB::table($tables['permissions'])
            ->where('name', 'clinics.manage')
            ->where('guard_name', 'web')
            ->value('id');

        if ($permissionId !== null) {
            DB::table($tables['role_has_permissions'])
                ->where($permissionPivot, $permissionId)
                ->delete();
            DB::table($tables['model_has_permissions'])
                ->where($permissionPivot, $permissionId)
                ->delete();
            DB::table($tables['permissions'])->where('id', $permissionId)->delete();
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
};
