<?php

namespace App\Actions;

use Illuminate\Http\UploadedFile;
use Illuminate\Validation\ValidationException;
use Symfony\Component\Process\Process;

class VerifyAdminFace
{
    /** @return list<float> */
    public function embedding(UploadedFile $image): array
    {
        $process = new Process([config('face.python'), app_path('Actions/face_match.py'),
            config('face.detector'), config('face.recognizer'), $image->getRealPath()]);
        $process->setTimeout(20);
        try {
            $process->run();
            $result = json_decode($process->getOutput(), true, flags: JSON_THROW_ON_ERROR);
        } catch (\Throwable) {
            throw ValidationException::withMessages(['image' => 'Face verification is unavailable. Please try again or contact your administrator.']);
        }
        if (! $process->isSuccessful() || ! isset($result['embedding']) || ! is_array($result['embedding']) || ! array_is_list($result['embedding']) || count($result['embedding']) !== 128) {
            throw ValidationException::withMessages(['image' => 'Use a clear, well-lit image with exactly one face looking at the camera.']);
        }
        foreach ($result['embedding'] as $value) {
            if (! is_numeric($value) || ! is_finite((float) $value)) {
                throw ValidationException::withMessages(['image' => 'Unable to read this face. Try again.']);
            }
        }

        return array_map('floatval', $result['embedding']);
    }

    /** @param list<float> $reference
     * @param list<float> $candidate */
    public function matches(array $reference, array $candidate): bool
    {
        if (count($reference) !== 128 || count($candidate) !== 128) {
            return false;
        }
        $dot = $left = $right = 0.0;
        foreach ($reference as $index => $value) {
            $dot += $value * $candidate[$index];
            $left += $value * $value;
            $right += $candidate[$index] * $candidate[$index];
        }

        return $left > 0 && $right > 0 && $dot / sqrt($left * $right) >= config('face.threshold');
    }
}
