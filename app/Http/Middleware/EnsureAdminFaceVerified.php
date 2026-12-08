<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminFaceVerified
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (config('face.enabled') && $user?->hasAnyRole(['admin', 'super_admin']) && ! $request->routeIs('admin-face.*', 'logout')) {
            $marker = $user->face_version ? $user->id.':'.$user->face_version : null;
            if (! $marker || $request->session()->get('admin_face_verified') !== $marker) {
                return to_route('admin-face.show');
            }
        }

        return $next($request);
    }
}
