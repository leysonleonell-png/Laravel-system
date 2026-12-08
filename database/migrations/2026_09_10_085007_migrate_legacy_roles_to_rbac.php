<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Map legacy roles (admin/manager/member) to the new hierarchy
     * (super_admin/admin/user) without touching any UI or design.
     */
    public function up(): void
    {
        DB::table('users')->where('role', 'admin')->update(['role' => 'super_admin']);
        DB::table('users')->where('role', 'manager')->update(['role' => 'admin']);
        DB::table('users')->where('role', 'member')->update(['role' => 'user']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('users')
            ->whereIn('role', ['super_admin', 'admin', 'user'])
            ->update([
                'role' => DB::raw("CASE role WHEN 'super_admin' THEN 'admin' WHEN 'admin' THEN 'manager' WHEN 'user' THEN 'member' ELSE role END"),
            ]);
    }
};
