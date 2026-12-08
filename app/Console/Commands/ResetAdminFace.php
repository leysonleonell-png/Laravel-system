<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class ResetAdminFace extends Command
{
    protected $signature = 'admin-face:reset {email : Administrator email}';

    protected $description = 'Remove an administrator face template and require fresh enrollment';

    public function handle(): int
    {
        $user = User::query()->where('email', $this->argument('email'))->first();
        if (! $user || ! $user->hasAnyRole(['admin', 'super_admin'])) {
            $this->error('Administrator not found.');

            return self::FAILURE;
        }
        if (! $this->confirm('Reset the face template for '.$user->email.'?')) {
            return self::FAILURE;
        }
        $user->forceFill(['face_embedding' => null, 'face_version' => null])->save();
        $this->info('Face template removed. Existing face verification is now invalid.');

        return self::SUCCESS;
    }
}
