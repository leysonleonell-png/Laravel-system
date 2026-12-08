<?php

namespace Database\Factories;

use App\Models\Appointment;
use App\Models\Patient;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Appointment>
 */
class AppointmentFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'patient_id' => Patient::factory(),
            'clinic_id' => fn (array $attributes) => Patient::query()->whereKey($attributes['patient_id'])->firstOrFail()->clinic_id,
            'user_id' => fn (array $attributes) => User::factory()->create(['clinic_id' => $attributes['clinic_id']])->id,
            'starts_at' => now()->addDay()->setTime(9, 0),
            'ends_at' => now()->addDay()->setTime(9, 30),
            'status' => 'scheduled',
            'reason' => 'General consultation',
        ];
    }
}
