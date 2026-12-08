<?php

use App\Models\Appointment;
use App\Models\Clinic;
use App\Models\Patient;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Role;

beforeEach(function () {
    config(['clinic.timezone' => 'UTC']);
});

test('appointment times are stored in UTC and displayed in the clinic timezone', function () {
    config(['clinic.timezone' => 'Asia/Manila']);
    $patient = Patient::factory()->create();
    $staff = User::factory()->create(['clinic_id' => $patient->clinic_id]);
    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)->post(route('appointments.store'), [
        'clinic_id' => $patient->clinic_id, 'patient_id' => $patient->id, 'user_id' => $staff->id,
        'starts_at' => '2026-11-01T09:00', 'ends_at' => '2026-11-01T09:30', 'status' => 'scheduled',
    ])->assertSessionHasNoErrors();
    expect(Appointment::sole()->starts_at->format('Y-m-d H:i'))->toBe('2026-11-01 01:00');
    $this->get(route('clinic-management.index', ['tab' => 'appointments']))
        ->assertInertia(fn (Assert $page) => $page->where('records.data.0.starts_at', '2026-11-01T09:00')->where('timezone', 'Asia/Manila'));
});

test('clinic operations require an administrator', function () {
    $this->get(route('clinic-management.index'))->assertRedirect(route('login'));
    $user = User::factory()->create(['role' => 'user']);
    $this->actingAs($user)->get(route('clinic-management.index'))->assertForbidden();
    $this->post(route('clinics.store'), ['name' => 'Unauthorized'])->assertForbidden();
    $this->post(route('patients.store'), [])->assertForbidden();
    $this->post(route('appointments.store'), [])->assertForbidden();
});

test('users with clinic management permission can manage clinic assignments', function () {
    Role::findByName('user')->givePermissionTo('clinics.manage');
    $manager = User::factory()->create(['role' => 'user']);
    $staff = User::factory()->create(['role' => 'user']);
    $clinic = Clinic::factory()->create();

    $this->actingAs($manager)
        ->get(route('clinic-management.index', ['tab' => 'staff']))
        ->assertInertia(fn (Assert $page) => $page
            ->component('clinic-management')
            ->where('auth.permissions', fn ($permissions) => $permissions->contains('clinics.manage'))
            ->where('records.data.0.can_assign', true));

    $this->put(route('staff.clinic', $staff), ['clinic_id' => $clinic->id])
        ->assertSessionHasNoErrors();

    expect($staff->refresh()->clinic_id)->toBe($clinic->id);
});

test('administrators create edit and delete empty clinics', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)->post(route('clinics.store'), ['name' => 'North Clinic', 'phone' => '12345'])->assertSessionHasNoErrors();
    $clinic = Clinic::sole();
    $this->put(route('clinics.update', $clinic), ['name' => 'South Clinic'])->assertSessionHasNoErrors();
    expect($clinic->refresh()->name)->toBe('South Clinic');
    $this->delete(route('clinics.destroy', $clinic))->assertSessionHasNoErrors();
    $this->assertModelMissing($clinic);
});

test('clinics with assigned records cannot be deleted', function () {
    $patient = Patient::factory()->create();
    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)->delete(route('clinics.destroy', $patient->clinic_id))->assertSessionHasErrors('record');
    $this->assertModelExists($patient->clinic);
});

test('administrators register edit search and delete patients', function () {
    $clinic = Clinic::factory()->create();
    $admin = User::factory()->create(['role' => 'admin']);
    $data = ['name' => 'Maria Santos', 'clinic_id' => $clinic->id, 'date_of_birth' => '1990-01-02', 'phone' => '09000000000'];
    $this->actingAs($admin)->post(route('patients.store'), $data)->assertSessionHasNoErrors();
    $patient = Patient::sole();
    $this->put(route('patients.update', $patient), [...$data, 'name' => 'Maria Cruz'])->assertSessionHasNoErrors();
    $this->get(route('clinic-management.index', ['tab' => 'patients', 'search' => 'Cruz', 'clinic_id' => $clinic->id]))
        ->assertInertia(fn (Assert $page) => $page->component('clinic-management')->has('records.data', 1)->where('records.data.0.name', 'Maria Cruz'));
    $this->delete(route('patients.destroy', $patient))->assertSessionHasNoErrors();
    $this->assertModelMissing($patient);
});

test('patients reject nonexistent clinics and future birth dates', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)->post(route('patients.store'), ['name' => 'Patient', 'clinic_id' => 99999, 'date_of_birth' => now()->addYear()->toDateString()])
        ->assertSessionHasErrors(['clinic_id', 'date_of_birth']);
    expect(Patient::count())->toBe(0);
});

test('administrators assign and unassign staff clinics', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $staff = User::factory()->create(['role' => 'user']);
    $clinic = Clinic::factory()->create();
    $this->actingAs($admin)->put(route('staff.clinic', $staff), ['clinic_id' => $clinic->id])->assertSessionHasNoErrors();
    expect($staff->refresh()->clinic_id)->toBe($clinic->id);
    $this->put(route('staff.clinic', $staff), ['clinic_id' => null])->assertSessionHasNoErrors();
    expect($staff->refresh()->clinic_id)->toBeNull();
});

test('staff assignment respects the existing user policy', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $superAdmin = User::factory()->create(['role' => 'super_admin']);
    $this->actingAs($admin)->put(route('staff.clinic', $superAdmin), ['clinic_id' => null])->assertForbidden();
});

test('appointments can be scheduled checked in completed and cancelled', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $patient = Patient::factory()->create();
    $staff = User::factory()->create(['clinic_id' => $patient->clinic_id]);
    $data = ['clinic_id' => $patient->clinic_id, 'patient_id' => $patient->id, 'user_id' => $staff->id, 'starts_at' => '2026-11-01T09:00', 'ends_at' => '2026-11-01T09:30', 'status' => 'scheduled'];
    $this->actingAs($admin)->post(route('appointments.store'), $data)->assertSessionHasNoErrors();
    $appointment = Appointment::sole();
    foreach (['checked_in', 'completed', 'cancelled'] as $status) {
        $this->put(route('appointments.update', $appointment), [...$data, 'status' => $status])->assertSessionHasNoErrors();
        expect($appointment->refresh()->status)->toBe($status);
    }
    $this->get(route('clinic-management.index', ['tab' => 'appointments', 'status' => 'cancelled']))
        ->assertInertia(fn (Assert $page) => $page->has('records.data', 1)->where('records.data.0.starts_at', '2026-11-01T09:00')->where('stats.patients', 1));
});

test('appointments reject patients and staff from another clinic', function () {
    $appointment = Appointment::factory()->create();
    $otherClinic = Clinic::factory()->create();
    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)->post(route('appointments.store'), [
        'clinic_id' => $otherClinic->id, 'patient_id' => $appointment->patient_id, 'user_id' => $appointment->user_id,
        'starts_at' => '2026-11-01T09:00', 'ends_at' => '2026-11-01T09:30', 'status' => 'scheduled',
    ])->assertSessionHasErrors(['patient_id', 'user_id']);
});

test('overlapping appointments are rejected but adjacent bookings are allowed', function () {
    $appointment = Appointment::factory()->create(['starts_at' => '2026-11-01 09:00:00', 'ends_at' => '2026-11-01 09:30:00']);
    $admin = User::factory()->create(['role' => 'admin']);
    $data = ['clinic_id' => $appointment->clinic_id, 'patient_id' => $appointment->patient_id, 'user_id' => $appointment->user_id, 'status' => 'scheduled'];
    $this->actingAs($admin)->post(route('appointments.store'), [...$data, 'starts_at' => '2026-11-01T09:15', 'ends_at' => '2026-11-01T09:45'])->assertSessionHasErrors('starts_at');
    $this->post(route('appointments.store'), [...$data, 'starts_at' => '2026-11-01T09:30', 'ends_at' => '2026-11-01T10:00'])->assertSessionHasNoErrors();
    expect(Appointment::count())->toBe(2);
});

test('appointments require an end time after the start time', function () {
    $appointment = Appointment::factory()->create();
    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)->post(route('appointments.store'), [
        'clinic_id' => $appointment->clinic_id, 'patient_id' => $appointment->patient_id, 'user_id' => $appointment->user_id,
        'starts_at' => '2026-11-01T10:00', 'ends_at' => '2026-11-01T09:00', 'status' => 'scheduled',
    ])->assertSessionHasErrors('ends_at');
});

test('appointment history protects patient deletion and clinic reassignment', function () {
    $appointment = Appointment::factory()->create();
    $clinic = Clinic::factory()->create();
    $admin = User::factory()->create(['role' => 'super_admin']);
    $this->actingAs($admin)->delete(route('patients.destroy', $appointment->patient_id))->assertSessionHasErrors('record');
    $this->put(route('patients.update', $appointment->patient_id), ['name' => 'Changed', 'clinic_id' => $clinic->id])->assertSessionHasErrors('clinic_id');
    $this->put(route('staff.clinic', $appointment->user_id), ['clinic_id' => $clinic->id])->assertSessionHasErrors('clinic_id');
});

test('regular users cannot modify or delete clinic records by guessing routes', function () {
    $appointment = Appointment::factory()->create();
    $user = User::factory()->create(['role' => 'user']);
    $this->actingAs($user)->put(route('appointments.update', $appointment), [])->assertForbidden();
    $this->put(route('patients.update', $appointment->patient_id), [])->assertForbidden();
    $this->delete(route('patients.destroy', $appointment->patient_id))->assertForbidden();
    $this->put(route('clinics.update', $appointment->clinic_id), [])->assertForbidden();
    $this->delete(route('clinics.destroy', $appointment->clinic_id))->assertForbidden();
    $this->put(route('staff.clinic', $user), ['clinic_id' => $appointment->clinic_id])->assertForbidden();
});
