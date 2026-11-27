<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\DepartmentScoped;
use App\Models\Document;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class DocumentController extends Controller
{
    use DepartmentScoped;

    public function index(Request $request): Response
    {
        $user = $request->user();
        $query = $this->scopeDepartment(Document::query()->with('uploader:id,name'), $user);

        if ($category = $request->string('category')->toString()) {
            $query->where('category', $category);
        }
        if ($search = $request->string('search')->toString()) {
            $query->where('title', 'like', "%{$search}%");
        }

        return Inertia::render('Documents/Index', [
            'documents' => $query->latest()->get(),
            'filters' => $request->only(['category', 'search']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', Document::class);
        $user = $request->user();

        $data = $request->validate([
            'department_id' => ['nullable', 'exists:departments,id'],
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:64'],
            'file' => ['required', 'file', 'max:20480'],
        ]);

        $departmentId = $this->resolveDepartmentId($user, $data['department_id'] ?? null);
        $file = $request->file('file');
        $path = $file->store("documents/{$departmentId}", 'local');

        $doc = Document::create([
            'department_id' => $departmentId,
            'uploaded_by' => $user->id,
            'title' => $data['title'],
            'category' => $data['category'],
            'file_name' => $file->getClientOriginalName(),
            'file_path' => $path,
            'file_size' => $file->getSize(),
            'mime_type' => $file->getMimeType(),
        ]);

        ActivityLogger::log('upload', 'document', $doc->id, null, ['title' => $doc->title], $departmentId);

        return back()->with('success', 'Document uploaded.');
    }

    public function download(Document $document): BinaryFileResponse
    {
        Gate::authorize('view', $document);
        $fullPath = Storage::disk('local')->path($document->file_path);
        abort_unless(is_file($fullPath), 404);

        return response()->download($fullPath, $document->file_name);
    }

    public function destroy(Document $document): RedirectResponse
    {
        Gate::authorize('delete', $document);
        Storage::disk('local')->delete($document->file_path);
        $document->delete();

        return back()->with('success', 'Document deleted.');
    }
}
