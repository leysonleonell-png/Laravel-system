<?php

use App\Http\Controllers\UserManagementController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {
    Route::get('users', [UserManagementController::class, 'index'])->middleware('permission:users.view')->name('users.index');
    Route::post('users', [UserManagementController::class, 'store'])->middleware('permission:users.create')->name('users.store');
    Route::put('users/{user}', [UserManagementController::class, 'update'])->middleware('permission:users.update')->name('users.update');
    Route::delete('users/{user}', [UserManagementController::class, 'destroy'])->middleware('permission:users.delete')->name('users.destroy');
    Route::post('users/{user}/verification-notification', [UserManagementController::class, 'resendVerification'])->middleware(['permission:users.update', 'throttle:6,1'])->name('users.verification.send');
    Route::post('users/{user}/verify', [UserManagementController::class, 'verify'])->middleware('permission:users.update')->name('users.verify');
});
