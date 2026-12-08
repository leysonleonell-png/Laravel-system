<?php

namespace App\Http\Controllers;

use App\Http\Requests\AppointmentRequest;
use App\Http\Requests\ClinicAssignmentRequest;
use App\Http\Requests\ClinicRequest;
use App\Http\Requests\PatientRequest;
use App\Models\Appointment;
use App\Models\Clinic;
use App\Models\Patient;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ClinicManagementController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'tab' => ['sometimes', Rule::in(['clinics', 'patients', 'appointments', 'staff'])],
            'search' => ['nullable', 'string', 'max:255'],
            'clinic_id' => ['nullable', 'integer', Rule::exists('clinics', 'id')],
            'status' => ['nullable', Rule::in(['scheduled', 'checked_in', 'completed', 'cancelled'])],
        ]);
        $tab = $filters['tab'] ?? 'clinics';
        $search = trim($filters['search'] ?? '');
        $clinicId = $filters['clinic_id'] ?? null;
        $query = match ($tab) {
            'patients' => Patient::query()->with('clinic:id,name')->orderBy('name'),
            'appointments' => Appointment::query()->with(['clinic:id,name', 'patient:id,name', 'user:id,name'])->orderByDesc('starts_at'),
            'staff' => User::query()->select('id', 'name', 'email', 'clinic_id')->with(['clinic:id,name', 'roles'])->orderBy('name'),
            default => Clinic::query()->withCount(['patients', 'staff'])->orderBy('name'),
        };
        if ($clinicId) {
            $query->where($tab === 'clinics' ? 'id' : 'clinic_id', $clinicId);
        }
        if ($search !== '') {
            if ($tab === 'appointments') {
                $query->whereHas('patient', fn ($patient) => $patient->where('name', 'like', "%{$search}%"));
            } else {
                $query->where('name', 'like', "%{$search}%");
            }
        }
        if ($tab === 'appointments' && ! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        Inertia::encryptHistory();

        return Inertia::render('clinic-management', [
            'activeTab' => $tab,
            'filters' => ['search' => $search, 'clinic_id' => $clinicId, 'status' => $filters['status'] ?? ''],
            'records' => $query->paginate(12)->withQueryString()->through(function ($record) use ($request) {
                $data = $record->toArray();
                if ($record instanceof User) {
                    $data['can_assign'] = $request->user()->can('assignClinic', $record);
                    unset($data['roles']);
                }
                if ($record instanceof Appointment) {
                    $data['starts_at'] = $record->starts_at->timezone(config('clinic.timezone'))->format('Y-m-d\TH:i');
                    $data['ends_at'] = $record->ends_at->timezone(config('clinic.timezone'))->format('Y-m-d\TH:i');
                }

                return $data;
            }),
            'clinics' => Clinic::query()->orderBy('name')->get(['id', 'name']),
            'patients' => $tab === 'appointments' ? Patient::query()->orderBy('name')->get(['id', 'name', 'clinic_id']) : [],
            'staff' => $tab === 'appointments' ? User::query()->whereNotNull('clinic_id')->orderBy('name')->get(['id', 'name', 'clinic_id']) : [],
            'stats' => [
                'clinics' => Clinic::count(),
                'patients' => Patient::count(),
                'today' => Appointment::query()->whereBetween('starts_at', [
                    Carbon::now(config('clinic.timezone'))->startOfDay()->utc(),
                    Carbon::now(config('clinic.timezone'))->endOfDay()->utc(),
                ])->where('status', '!=', 'cancelled')->count(),
                'staff' => User::query()->whereNotNull('clinic_id')->count(),
            ],
            'timezone' => config('clinic.timezone'),
        ]);
    }

    public function storeClinic(ClinicRequest $request): RedirectResponse
    {
        Clinic::create($request->validated());

        return $this->saved('clinics', 'Clinic created.');
    }

    public function updateClinic(ClinicRequest $request, Clinic $clinic): RedirectResponse
    {
        $clinic->update($request->validated());

        return $this->saved('clinics', 'Clinic updated.');
    }

    public function destroyClinic(Clinic $clinic): RedirectResponse
    {
        if ($clinic->patients()->exists() || $clinic->staff()->exists() || $clinic->appointments()->exists()) {
            throw ValidationException::withMessages(['record' => 'This clinic has linked patients, staff, or appointments. Reassign its records before deleting it.']);
        }
        $clinic->delete();

        return $this->saved('clinics', 'Clinic deleted.');
    }

    public function storePatient(PatientRequest $request): RedirectResponse
    {
        Patient::create($request->validated());

        return $this->saved('patients', 'Patient registered.');
    }

    public function updatePatient(PatientRequest $request, Patient $patient): RedirectResponse
    {
        $patient->update($request->validated());

        return $this->saved('patients', 'Patient updated.');
    }

    public function destroyPatient(Patient $patient): RedirectResponse
    {
        if ($patient->appointments()->exists()) {
            throw ValidationException::withMessages(['record' => 'This patient has appointment history and cannot be deleted.']);
        }
        $patient->delete();

        return $this->saved('patients', 'Patient deleted.');
    }

    public function assignClinic(ClinicAssignmentRequest $request, User $user): RedirectResponse
    {
        DB::transaction(function () use ($request, $user): void {
            $lockedUser = User::query()->lockForUpdate()->findOrFail($user->id);
            $clinicId = $request->validated('clinic_id');
            if ($lockedUser->clinic_id !== ($clinicId === null ? null : (int) $clinicId)
                && Appointment::query()->where('user_id', $user->id)->whereIn('status', ['scheduled', 'checked_in'])->exists()) {
                throw ValidationException::withMessages(['clinic_id' => 'Complete, cancel, or reassign this staff member’s active appointments before changing their clinic.']);
            }
            $lockedUser->forceFill(['clinic_id' => $clinicId])->save();
        });

        return $this->saved('staff', 'Clinic assignment saved.');
    }

    public function storeAppointment(AppointmentRequest $request): RedirectResponse
    {
        $this->saveAppointment($request);

        return $this->saved('appointments', 'Appointment scheduled.');
    }

    public function updateAppointment(AppointmentRequest $request, Appointment $appointment): RedirectResponse
    {
        $this->saveAppointment($request, $appointment);

        return $this->saved('appointments', 'Appointment updated.');
    }

    private function saveAppointment(AppointmentRequest $request, ?Appointment $appointment = null): void
    {
        DB::transaction(function () use ($request, $appointment): void {
            $data = $request->validated();
            $data['starts_at'] = Carbon::parse($data['starts_at'], config('clinic.timezone'))->utc()->toDateTimeString();
            $data['ends_at'] = Carbon::parse($data['ends_at'], config('clinic.timezone'))->utc()->toDateTimeString();
            $staff = User::query()->lockForUpdate()->findOrFail($request->integer('user_id'));
            $patient = Patient::query()->lockForUpdate()->findOrFail($request->integer('patient_id'));
            if ((int) $staff->clinic_id !== (int) $data['clinic_id'] || (int) $patient->clinic_id !== (int) $data['clinic_id']) {
                throw ValidationException::withMessages(['clinic_id' => 'The patient and staff member must belong to this clinic.']);
            }
            if (in_array($data['status'], ['scheduled', 'checked_in'], true)) {
                $overlap = Appointment::query()
                    ->when($appointment, fn ($query) => $query->where('id', '!=', $appointment->id))
                    ->whereIn('status', ['scheduled', 'checked_in'])
                    ->where('starts_at', '<', $data['ends_at'])
                    ->where('ends_at', '>', $data['starts_at'])
                    ->where(fn ($query) => $query->where('user_id', $data['user_id'])->orWhere('patient_id', $data['patient_id']))
                    ->exists();
                if ($overlap) {
                    throw ValidationException::withMessages(['starts_at' => 'The patient or staff member already has an appointment during this time.']);
                }
            }
            if ($appointment) {
                $appointment->update($data);
            } else {
                Appointment::create($data);
            }
        });
    }

    private function saved(string $tab, string $message): RedirectResponse
    {
        Inertia::flash('toast', ['type' => 'success', 'message' => $message]);

        return to_route('clinic-management.index', ['tab' => $tab]);
    }
}
