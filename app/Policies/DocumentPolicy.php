<?php

namespace App\Policies;

use App\Models\Document;
use App\Models\User;

class DocumentPolicy
{
    public function view(User $user, Document $document): bool
    {
        if ($user->isAdmin()) {
            return true;
        }
        if ($user->isStudent()) {
            return false;
        }

        return $user->department_id === $document->department_id;
    }

    public function create(User $user): bool
    {
        return ! $user->isStudent();
    }

    public function delete(User $user, Document $document): bool
    {
        if ($user->isAdmin()) {
            return true;
        }
        if ($user->isStudent() || $user->department_id !== $document->department_id) {
            return false;
        }

        return $user->isHead() || $user->isSecretary() || $document->uploaded_by === $user->id;
    }
}
