<?php

use App\Http\Controllers\AdminFaceVerificationController;
use App\Http\Controllers\ClinicManagementController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\WelcomeController;
use Illuminate\Support\Facades\Route;

Route::get('/', WelcomeController::class)->name('home');

Route::middleware(['auth', 'role:super_admin|admin'])->group(function () {
    Route::get('admin-face', [AdminFaceVerificationController::class, 'show'])->name('admin-face.show');
    Route::post('admin-face', [AdminFaceVerificationController::class, 'store'])->middleware('throttle:5,1')->name('admin-face.store');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->middleware('permission:dashboard.view')->name('dashboard');
});

require __DIR__.'/users.php';
require __DIR__.'/rbac.php';
require __DIR__.'/settings.php';

Route::middleware(['auth', 'role_or_permission:super_admin|admin|clinics.manage'])->group(function () {
    Route::get('clinic-management', [ClinicManagementController::class, 'index'])->name('clinic-management.index');
    Route::post('clinics', [ClinicManagementController::class, 'storeClinic'])->name('clinics.store');
    Route::put('clinics/{clinic}', [ClinicManagementController::class, 'updateClinic'])->name('clinics.update');
    Route::delete('clinics/{clinic}', [ClinicManagementController::class, 'destroyClinic'])->name('clinics.destroy');
    Route::post('patients', [ClinicManagementController::class, 'storePatient'])->name('patients.store');
    Route::put('patients/{patient}', [ClinicManagementController::class, 'updatePatient'])->name('patients.update');
    Route::delete('patients/{patient}', [ClinicManagementController::class, 'destroyPatient'])->name('patients.destroy');
    Route::post('appointments', [ClinicManagementController::class, 'storeAppointment'])->name('appointments.store');
    Route::put('appointments/{appointment}', [ClinicManagementController::class, 'updateAppointment'])->name('appointments.update');
    Route::put('staff/{user}/clinic', [ClinicManagementController::class, 'assignClinic'])->name('staff.clinic');
});
