<?php

use App\Http\Controllers\PermissionManagementController;
use App\Http\Controllers\RoleManagementController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {
    Route::get('roles', [RoleManagementController::class, 'index'])->middleware('permission:roles.view')->name('roles.index');
    Route::post('roles', [RoleManagementController::class, 'store'])->middleware('permission:roles.create')->name('roles.store');
    Route::put('roles/{role}', [RoleManagementController::class, 'update'])->middleware('permission:roles.update')->name('roles.update');
    Route::delete('roles/{role}', [RoleManagementController::class, 'destroy'])->middleware('permission:roles.delete')->name('roles.destroy');

    Route::get('permissions', [PermissionManagementController::class, 'index'])->middleware('permission:permissions.view')->name('permissions.index');
    Route::post('permissions', [PermissionManagementController::class, 'store'])->middleware('permission:permissions.create')->name('permissions.store');
    Route::put('permissions/{permission}', [PermissionManagementController::class, 'update'])->middleware('permission:permissions.update')->name('permissions.update');
    Route::delete('permissions/{permission}', [PermissionManagementController::class, 'destroy'])->middleware('permission:permissions.delete')->name('permissions.destroy');
});
